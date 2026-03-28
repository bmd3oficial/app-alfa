import { createFinanceDependencies } from '@/enterprise/finance/infrastructure/finance.factory'
import { registerIncidentFinanceHandler } from '@/enterprise/incidents/application/event-handlers/create-finance-account-on-incident.handler'
import { registerIncidentNotificationHandler } from '@/notifications/application/event-handlers/notify-on-incident.handler'
import { createGetUsersByPermission } from '@/notifications/infra/get-users-by-permission'
import { getGlobalSSEManager } from '@/notifications/infra/sse-connection-manager'
import { createNotificationDependencies } from '@/notifications/infra/notification.factory'
import { NotificationScheduler } from '@/notifications/infra/notification.scheduler'
import { createApp } from '@/app'
import {
  EVENT_HANDLER_TIMEOUT_MS,
  GRACEFUL_SHUTDOWN_TIMEOUT_MS,
  MAX_RETRY_DELAY_MS,
  MIN_RETRY_DELAY_MS,
  OUTBOX_PROCESSOR_BATCH_SIZE,
  OUTBOX_PROCESSOR_INTERVAL_MS,
} from '@/shared/domain/constants'
import { validateEnv } from '@/shared/infra/config/env'
import { db } from '@/shared/infra/database/connection'
import { InMemoryEventBus } from '@/shared/infra/events/in-memory-event-bus'
import {
  createKurrentClient,
  disconnectKurrentDB,
} from '@/shared/infra/events/kurrentdb-connection'
import { KurrentDBEventBus } from '@/shared/infra/events/kurrentdb-event-bus'
import { OutboxProcessor } from '@/shared/infra/events/outbox-processor'
import { createContextLogger } from '@/shared/infra/logging/logger'
import { setGlobalEventBus } from '@/shared/infra/plugins/event-bus.plugin'
import { getGlobalFileStorage } from '@/shared/infra/plugins/file-storage.plugin'
import { LogRetentionScheduler } from '@/shared/infra/scheduler/log-retention.scheduler'
import { registerActivityLogHandlers } from '@/system-logs/application/event-handlers/log-activity.handler'
import { ActivityLogWriterAdapter } from '@/system-logs/infra/activity-log-writer.adapter'
import { createLogsDependencies } from '@/system-logs/infra/logs.factory'

validateEnv()

const appLog = createContextLogger('App')

// Validate file storage connectivity (fail fast if S3/MinIO is configured but unreachable)
const fileStorage = getGlobalFileStorage()
if (process.env.FILE_STORAGE_TYPE && process.env.FILE_STORAGE_TYPE !== 'local') {
  if (fileStorage.initialize) {
    try {
      await fileStorage.initialize()
      appLog.info('File storage initialized successfully')
    } catch (error) {
      appLog.fatal({ err: error }, 'File storage initialization failed')
      process.exit(1)
    }
  }
}

function getEnvConfig() {
  const streamPrefix = process.env.KURRENTDB_STREAM_PREFIX ?? 'alfa'

  const maxRetries = parseInt(process.env.KURRENTDB_MAX_RETRIES ?? '3', 10)
  if (isNaN(maxRetries) || maxRetries < 0 || maxRetries > 10) {
    throw new Error(
      `Invalid KURRENTDB_MAX_RETRIES: ${process.env.KURRENTDB_MAX_RETRIES}. Must be 0-10.`
    )
  }

  const retryDelayMs = parseInt(process.env.KURRENTDB_RETRY_DELAY_MS ?? '1000', 10)
  if (
    isNaN(retryDelayMs) ||
    retryDelayMs < MIN_RETRY_DELAY_MS ||
    retryDelayMs > MAX_RETRY_DELAY_MS
  ) {
    throw new Error(
      `Invalid KURRENTDB_RETRY_DELAY_MS: ${process.env.KURRENTDB_RETRY_DELAY_MS}. Must be ${MIN_RETRY_DELAY_MS}-${MAX_RETRY_DELAY_MS}.`
    )
  }

  appLog.info({ streamPrefix, maxRetries, retryDelayMs }, 'KurrentDB config')

  return { streamPrefix, maxRetries, retryDelayMs }
}

// --- KurrentDB with graceful degradation ---
// If KurrentDB is unavailable, fall back to InMemoryEventBus.
// Events are still handled in-process; outbox processor only runs with KurrentDB.

function registerEventHandlers(bus: KurrentDBEventBus | InMemoryEventBus): void {
  const activityLogWriter = new ActivityLogWriterAdapter(db)
  registerActivityLogHandlers(bus, activityLogWriter)

  const financeDeps = createFinanceDependencies(db, bus, getGlobalFileStorage())
  registerIncidentFinanceHandler(bus, financeDeps.useCases.createAccount)

  const notifDeps = createNotificationDependencies(db)
  const getUsersByPerm = createGetUsersByPermission(db)
  registerIncidentNotificationHandler(bus, notifDeps.useCases.createNotification, getUsersByPerm)
}

let eventBus: KurrentDBEventBus | InMemoryEventBus
let usingFallbackEventBus = false
let outboxProcessor: OutboxProcessor | null = null

try {
  const kurrentClient = createKurrentClient()
  const kurrentEventBus = new KurrentDBEventBus(kurrentClient, getEnvConfig(), db)
  eventBus = kurrentEventBus

  // CRITICAL: Subscribers must be registered BEFORE connect()
  registerEventHandlers(eventBus)
  setGlobalEventBus(eventBus)

  await kurrentEventBus.connect()
  appLog.info('EventBus connected (KurrentDB)')

  // Outbox processor retries pending events that failed to publish
  const { streamPrefix } = getEnvConfig()
  outboxProcessor = new OutboxProcessor(db, kurrentClient, {
    streamPrefix,
    intervalMs: OUTBOX_PROCESSOR_INTERVAL_MS,
    batchSize: OUTBOX_PROCESSOR_BATCH_SIZE,
  })
  outboxProcessor.start()
} catch (error) {
  appLog.warn(
    { err: error instanceof Error ? error.message : error },
    'KurrentDB unavailable, using InMemoryEventBus fallback'
  )
  usingFallbackEventBus = true

  eventBus = new InMemoryEventBus()
  registerEventHandlers(eventBus)
  setGlobalEventBus(eventBus)
  appLog.info('EventBus ready (InMemory fallback)')
}

// Start log retention scheduler
const logRetentionDays = parseInt(process.env.LOG_RETENTION_DAYS ?? '90', 10)
const logsDeps = createLogsDependencies(db)
const logRetentionScheduler = new LogRetentionScheduler(logsDeps.useCases.cleanupSystemLogs, {
  retentionDays: logRetentionDays,
})
logRetentionScheduler.start()

// Start notification scheduler (daily expiry checks)
const notificationDeps = createNotificationDependencies(db)
const notificationScheduler = new NotificationScheduler(
  db,
  notificationDeps.useCases.createNotification
)
notificationScheduler.start()

// Start SSE connection cleanup
const sseManager = getGlobalSSEManager()
sseManager.startCleanup()

const app = createApp({ eventBus, usingFallbackEventBus })
await app.listen(process.env.PORT ?? 4000)

appLog.info({ host: app.server?.hostname, port: app.server?.port }, 'Server running')

// Graceful shutdown
let isShuttingDown = false

async function gracefulShutdown(signal: string): Promise<void> {
  if (isShuttingDown) {
    appLog.warn({ signal }, 'Signal received again, forcing exit')
    process.exit(1)
  }

  isShuttingDown = true
  appLog.info({ signal }, 'Starting graceful shutdown')

  try {
    sseManager.stopCleanup()
    notificationScheduler.stop()
    logRetentionScheduler.stop()

    if (outboxProcessor) {
      outboxProcessor.stop()
    }

    app.server?.stop()

    if (!usingFallbackEventBus && eventBus instanceof KurrentDBEventBus) {
      await eventBus.waitForHandlersToComplete({ timeoutMs: EVENT_HANDLER_TIMEOUT_MS })
      await eventBus.disconnect()
      await disconnectKurrentDB()
    }

    appLog.info('Graceful shutdown completed')
    process.exit(0)
  } catch (error) {
    appLog.error({ err: error }, 'Error during shutdown')
    process.exit(1)
  }
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'))
process.on('SIGINT', () => gracefulShutdown('SIGINT'))

process.on('uncaughtException', (error) => {
  appLog.fatal({ err: error }, 'Uncaught exception, shutting down')
  process.exit(1)
})

process.on('unhandledRejection', (reason) => {
  appLog.fatal({ err: reason }, 'Unhandled rejection, shutting down')
  process.exit(1)
})

// Force kill after timeout if graceful shutdown is stuck
setTimeout(() => {
  if (isShuttingDown) {
    appLog.fatal(
      { timeoutMs: GRACEFUL_SHUTDOWN_TIMEOUT_MS },
      'Graceful shutdown timeout, forcing exit'
    )
    process.exit(1)
  }
}, GRACEFUL_SHUTDOWN_TIMEOUT_MS).unref()
