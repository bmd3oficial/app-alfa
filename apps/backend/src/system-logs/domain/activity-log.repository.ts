import type {
  ActivityLog,
  ListActivityLogsInput,
  ListActivityLogsResult,
} from './activity-log.entity'

/**
 * Repository interface for activity logs
 */
export interface ActivityLogRepository {
  /**
   * Find all activity logs with optional filters
   */
  findAll(input: ListActivityLogsInput): Promise<ListActivityLogsResult>

  /**
   * Count total logs matching filters
   */
  count(input: Omit<ListActivityLogsInput, 'limit' | 'offset'>): Promise<number>

  /**
   * Find logs by entity type
   */
  findByEntity(entity: string, input: ListActivityLogsInput): Promise<ListActivityLogsResult>

  /**
   * Find logs by entity type and entity ID
   */
  findByEntityAndId(
    entity: string,
    entityId: string,
    input: ListActivityLogsInput
  ): Promise<ListActivityLogsResult>

  /**
   * Get all logs for export (no pagination)
   */
  findAllForExport(input: Omit<ListActivityLogsInput, 'limit' | 'offset'>): Promise<ActivityLog[]>

  /**
   * Get distinct entity types
   */
  getEntityTypes(): Promise<string[]>

  /**
   * Get distinct actions
   */
  getActions(): Promise<string[]>
}
