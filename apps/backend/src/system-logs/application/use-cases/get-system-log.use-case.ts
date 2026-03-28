import { SystemLogNotFoundError } from '@/system-logs/domain/errors/system-log.errors'
import type { SystemLog } from '@/system-logs/domain/system-log.entity'
import type { SystemLogRepository } from '@/system-logs/domain/system-log.repository'

export interface GetSystemLogInput {
  id: number
}

export class GetSystemLogUseCase {
  constructor(private readonly repository: SystemLogRepository) {}

  async execute(input: GetSystemLogInput): Promise<SystemLog> {
    const log = await this.repository.findById(input.id)

    if (!log) {
      throw new SystemLogNotFoundError(input.id)
    }

    return log
  }
}
