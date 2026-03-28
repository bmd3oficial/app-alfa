/**
 * System Log Entity
 * Represents detailed user activity logging for observability and traceability
 */
export interface SystemLog {
  id: number
  userId: string
  action: string
  module: string
  description: string | null
  ipAddress: string | null
  userAgent: string | null
  entityType: string | null
  entityId: number | null
  oldValues: Record<string, unknown> | null
  newValues: Record<string, unknown> | null
  createdAt: Date
}

/**
 * Input for listing system logs with filters
 */
export interface ListSystemLogsInput {
  limit?: number
  offset?: number
  userId?: string
  action?: string
  module?: string
  entityType?: string
  entityId?: number
  from?: Date
  to?: Date
}

/**
 * Result of listing system logs
 */
export interface ListSystemLogsResult {
  logs: SystemLog[]
  total: number
}

/**
 * Input for creating a system log entry
 */
export interface CreateSystemLogInput {
  userId: string
  action: string
  module: string
  description?: string
  ipAddress?: string
  userAgent?: string
  entityType?: string
  entityId?: number
  oldValues?: Record<string, unknown>
  newValues?: Record<string, unknown>
}

/**
 * Input for cleanup operation
 */
export interface CleanupSystemLogsInput {
  olderThanDays: number
}
