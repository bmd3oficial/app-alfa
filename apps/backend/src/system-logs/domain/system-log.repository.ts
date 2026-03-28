import type {
  CreateSystemLogInput,
  ListSystemLogsInput,
  ListSystemLogsResult,
  SystemLog,
} from './system-log.entity'

/**
 * Repository interface for system logs
 */
export interface SystemLogRepository {
  /**
   * Find all system logs with optional filters
   */
  findAll(input: ListSystemLogsInput): Promise<ListSystemLogsResult>

  /**
   * Count total logs matching filters
   */
  count(input: Omit<ListSystemLogsInput, 'limit' | 'offset'>): Promise<number>

  /**
   * Find a single log by ID
   */
  findById(id: number): Promise<SystemLog | null>

  /**
   * Get distinct module names
   */
  getModules(): Promise<string[]>

  /**
   * Get distinct action names
   */
  getActions(): Promise<string[]>

  /**
   * Create a new system log entry
   */
  create(input: CreateSystemLogInput): Promise<SystemLog>

  /**
   * Delete a single log by ID
   * @returns true if a log was deleted, false if not found
   */
  delete(id: number): Promise<boolean>

  /**
   * Delete logs older than a given date
   * @returns the number of deleted logs
   */
  deleteOlderThan(date: Date): Promise<number>
}
