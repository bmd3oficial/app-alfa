/**
 * Activity Log Entity
 * Represents a single log entry in the system
 */
export interface ActivityLog {
  id: number
  eventId: string
  action: string
  entity: string
  entityId: string | null
  details: Record<string, unknown> | null
  occurredOn: Date
  createdAt: Date
}

/**
 * Input for listing activity logs with filters
 */
export interface ListActivityLogsInput {
  limit?: number
  offset?: number
  entity?: string
  action?: string
  entityId?: string
  from?: Date
  to?: Date
}

/**
 * Result of listing activity logs
 */
export interface ListActivityLogsResult {
  logs: ActivityLog[]
  total: number
}

/**
 * Input for exporting activity logs
 */
export interface ExportActivityLogsInput {
  format: 'csv' | 'json'
  entity?: string
  action?: string
  entityId?: string
  from?: Date
  to?: Date
}
