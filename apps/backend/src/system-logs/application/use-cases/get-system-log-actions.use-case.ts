import type { SystemLogRepository } from '@/system-logs/domain/system-log.repository'

export class GetSystemLogActionsUseCase {
  constructor(private readonly repository: SystemLogRepository) {}

  async execute(): Promise<string[]> {
    return this.repository.getActions()
  }
}
