import { sql } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { getPermissionCacheSize } from '@/auth/infra/guards/permission.guard'
import { getDriverSessionCount } from '@/auth/infra/driver-session.store'
import { getGlobalSSEManager } from '@/notifications/infra/sse-connection-manager'
import { db } from '@/shared/infra/database/connection'
import {
  dbPoolActiveConnections,
  dbPoolIdleConnections,
  driverSessionCacheEntries,
  outboxPendingEvents,
  permissionCacheEntries,
  register,
  sseActiveConnections,
} from './metrics-registry'

async function collectDynamicGauges(): Promise<void> {
  // SSE connections
  sseActiveConnections.set(getGlobalSSEManager().getConnectionCount())

  // Cache sizes
  permissionCacheEntries.set(getPermissionCacheSize())
  driverSessionCacheEntries.set(getDriverSessionCount())

  // DB pool stats via pg_stat_activity
  try {
    const result = await db.execute(sql`
      SELECT
        count(*) FILTER (WHERE state = 'active') AS active,
        count(*) FILTER (WHERE state = 'idle') AS idle
      FROM pg_stat_activity
      WHERE datname = current_database()
        AND application_name = 'alfa-backend-bun'
    `)
    const row = (result as unknown as Array<{ active: string; idle: string }>)[0]
    if (row) {
      dbPoolActiveConnections.set(parseInt(row.active ?? '0', 10))
      dbPoolIdleConnections.set(parseInt(row.idle ?? '0', 10))
    }
  } catch {
    // If we can't query pg_stat_activity, skip
  }

  // Outbox pending count
  try {
    const outboxResult = await db.execute(sql`
      SELECT count(*) AS cnt FROM domain_events WHERE status = 'pending'
    `)
    const outboxRow = (outboxResult as unknown as Array<{ cnt: string }>)[0]
    if (outboxRow) {
      outboxPendingEvents.set(parseInt(outboxRow.cnt ?? '0', 10))
    }
  } catch {
    // Table may not exist if using InMemory event bus
  }
}

export const metricsController = new Elysia().get('/metrics', async ({ set }) => {
  await collectDynamicGauges()
  set.headers['content-type'] = register.contentType
  return register.metrics()
})
