import client from 'prom-client'

export const register = new client.Registry()

// Collect default Node.js metrics (memory, CPU, event loop, etc.)
client.collectDefaultMetrics({ register })

// --- HTTP ---

export const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'path', 'status'] as const,
  registers: [register],
})

export const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'path', 'status'] as const,
  buckets: [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [register],
})

// --- SSE ---

export const sseActiveConnections = new client.Gauge({
  name: 'sse_active_connections',
  help: 'Number of active SSE connections',
  registers: [register],
})

// --- Event Bus ---

export const eventBusEventsPublished = new client.Counter({
  name: 'event_bus_events_published_total',
  help: 'Total events published to event bus',
  labelNames: ['event_type'] as const,
  registers: [register],
})

export const eventBusEventsFailed = new client.Counter({
  name: 'event_bus_events_failed_total',
  help: 'Total events that failed to publish',
  labelNames: ['event_type'] as const,
  registers: [register],
})

// --- Outbox ---

export const outboxPendingEvents = new client.Gauge({
  name: 'outbox_pending_events',
  help: 'Number of pending outbox events',
  registers: [register],
})

export const outboxEventsPublished = new client.Counter({
  name: 'outbox_events_published_total',
  help: 'Total events published from outbox',
  registers: [register],
})

export const outboxDeadLetter = new client.Counter({
  name: 'outbox_dead_letter_total',
  help: 'Total events moved to dead letter queue',
  registers: [register],
})

// --- DB Pool ---

export const dbPoolActiveConnections = new client.Gauge({
  name: 'db_pool_active_connections',
  help: 'Number of active database connections',
  registers: [register],
})

export const dbPoolIdleConnections = new client.Gauge({
  name: 'db_pool_idle_connections',
  help: 'Number of idle database connections',
  registers: [register],
})

// --- Caches ---

export const permissionCacheEntries = new client.Gauge({
  name: 'permission_cache_entries',
  help: 'Number of entries in permission cache',
  registers: [register],
})

export const driverSessionCacheEntries = new client.Gauge({
  name: 'driver_session_cache_entries',
  help: 'Number of entries in driver session cache',
  registers: [register],
})
