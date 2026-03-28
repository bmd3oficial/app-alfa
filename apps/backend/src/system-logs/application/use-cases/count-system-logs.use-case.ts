import type { SystemLogRepository } from '@/system-logs/domain/system-log.repository'

export interface CountSystemLogsInput {
  userId?: string
  action?: string
  module?: string
  entityType?: string
  entityId?: number
  from?: Date
  to?: Date
}

export class CountSystemLogsUseCase {
  constructor(private readonly repository: SystemLogRepository) {}

  async execute(input: CountSystemLogsInput = {}): Promise<number> {
    return this.repository.count(input)
  }
}
