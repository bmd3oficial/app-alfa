import type {} from './types/elysia-typebox-compat'
import { cors } from '@elysiajs/cors'
import { swagger } from '@elysiajs/swagger'
import { sql } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { rateLimit } from 'elysia-rate-limit'
import { authController } from '@/auth/infra/auth.controller'
import { authHandler } from '@/auth/infra/auth.handler'
import { clientsController } from '@/enterprise/clients/presentation/http/clients.controller'
import { contractsController } from '@/enterprise/contracts/presentation/http/contracts.controller'
import { financeController } from '@/enterprise/finance/presentation/http/finance.controller'
import { fleetController } from '@/enterprise/fleet/presentation/http/fleet.controller'
import { permissionGroupsController } from '@/enterprise/identity/presentation/http/permission-groups.controller'
import { permissionsController } from '@/enterprise/identity/presentation/http/permissions.controller'
import { usersController } from '@/enterprise/identity/presentation/http/users.controller'
import { incidentsController } from '@/enterprise/incidents/presentation/http/incidents.controller'
import { measurementsController } from '@/enterprise/measurements/presentation/http/measurements.controller'
import { operationsController } from '@/enterprise/operations/presentation/http/operations.controller'
import {
  supplierCategoriesController,
  supplierContractsController,
  suppliersController,
} from '@/enterprise/suppliers/presentation/http/suppliers.controller'
import { dashboardController } from '@/enterprise/system/presentation/http/dashboard.controller'
import { notificationsController } from '@/notifications/presentation/http/notification.controller'
import {
  RATE_LIMIT_GLOBAL_DURATION_MS,
  RATE_LIMIT_GLOBAL_MAX_REQUESTS,
} from '@/shared/domain/constants'
import { buildAllowedOrigins } from '@/shared/infra/config/cors-origins'
import { db } from '@/shared/infra/database/connection'
import { InMemoryEventBus } from '@/shared/infra/events/in-memory-event-bus'
import { KurrentDBEventBus } from '@/shared/infra/events/kurrentdb-event-bus'
import { legacyCompatController } from '@/shared/infra/http/legacy-compat.controller'
import { metricsController } from '@/shared/infra/metrics/metrics.controller'
import { metricsPlugin } from '@/shared/infra/metrics/metrics.plugin'
import { errorPlugin } from '@/shared/infra/plugins/error.plugin'
import { loggerPlugin } from '@/shared/infra/plugins/logger.plugin'
import { securityHeadersPlugin } from '@/shared/infra/plugins/security-headers.plugin'
import { logsController } from '@/system-logs/infra/http/logs.controller'
import { systemLogsController } from '@/system-logs/infra/http/system-logs.controller'

export interface CreateAppOptions {
  eventBus: KurrentDBEventBus | InMemoryEventBus
  usingFallbackEventBus: boolean
}

function buildCorsOriginValidator() {
  const isProduction = process.env.NODE_ENV === 'production'

  if (!isProduction) {
    return () => true
  }

  const corsAllowedOrigins = buildAllowedOrigins()

  return (request: Request): boolean => {
    const origin = request.headers.get('origin')
    if (!origin) return false
    return corsAllowedOrigins.includes(origin)
  }
}

export function createApp({ eventBus, usingFallbackEventBus }: CreateAppOptions) {
  const isProduction = process.env.NODE_ENV === 'production'
  const validateCorsOrigin = buildCorsOriginValidator()

  const baseApp = new Elysia().use(
    cors({
      origin: validateCorsOrigin,
      credentials: true,
    })
  )

  const appWithDocs = !isProduction
    ? baseApp.use(
      swagger({
        documentation: {
          info: {
            title: 'Alfa Logistica API',
            version: '1.0.0',
            description: 'API para gerenciamento de logistica',
          },
        },
      })
    )
    : baseApp

  const app = appWithDocs
    .use(
      rateLimit({
        duration: RATE_LIMIT_GLOBAL_DURATION_MS,
        max: RATE_LIMIT_GLOBAL_MAX_REQUESTS,
        scoping: 'global',
        headers: true,
      })
    )
    .use(metricsPlugin)
    .use(loggerPlugin)
    .use(errorPlugin)
    .use(securityHeadersPlugin)
    .use(authHandler)
    .use(legacyCompatController)
    .group('/api/v1', (groupApp) =>
      groupApp
        .use(authController)
        .use(usersController)
        .use(permissionGroupsController)
        .use(permissionsController)
        .use(clientsController)
        .use(contractsController)
        .use(measurementsController)
        .use(fleetController)
        .use(operationsController)
        .use(incidentsController)
        .use(financeController)
        .use(suppliersController)
        .use(supplierCategoriesController)
        .use(supplierContractsController)
        .use(notificationsController)
        .use(logsController)
        .use(systemLogsController)
        .use(dashboardController)
    )
    .use(metricsController)
    .get('/health', async ({ set }) => {
      let kurrentDBStatus: 'up' | 'down' | 'fallback' = 'fallback'
      if (!usingFallbackEventBus && eventBus instanceof KurrentDBEventBus) {
        kurrentDBStatus = eventBus.isHealthy() ? 'up' : 'down'
      }

      let dbHealthy = false
      try {
        await Promise.race([
          db.execute(sql`SELECT 1`),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000)),
        ])
        dbHealthy = true
      } catch {
        dbHealthy = false
      }

      if (!dbHealthy) {
        set.status = 503
      }

      const status = !dbHealthy
        ? 'unhealthy'
        : usingFallbackEventBus || kurrentDBStatus !== 'up'
          ? 'degraded'
          : 'healthy'

      return {
        status,
        timestamp: new Date().toISOString(),
        services: {
          database: dbHealthy ? 'up' : 'down',
          kurrentdb: kurrentDBStatus,
        },
      }
    })

  return app
}

export type App = ReturnType<typeof createApp>
