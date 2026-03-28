import { InvalidCleanupDaysError } from '@/system-logs/domain/errors/system-log.errors'
import type { SystemLogRepository } from '@/system-logs/domain/system-log.repository'

export interface CleanupSystemLogsInput {
  daysToKeep: number
}

export interface CleanupSystemLogsOutput {
  deletedCount: number
  olderThan: Date
}

export class CleanupSystemLogsUseCase {
  constructor(private readonly repository: SystemLogRepository) {}

  async execute(input: CleanupSystemLogsInput): Promise<CleanupSystemLogsOutput> {
    if (!Number.isInteger(input.daysToKeep) || input.daysToKeep < 1) {
      throw new InvalidCleanupDaysError(input.daysToKeep)
    }

    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - input.daysToKeep)

    const deletedCount = await this.repository.deleteOlderThan(cutoffDate)

    return { deletedCount, olderThan: cutoffDate }
  }
}
