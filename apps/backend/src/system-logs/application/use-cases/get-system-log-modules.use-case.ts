import type { SystemLogRepository } from '@/system-logs/domain/system-log.repository'

export class GetSystemLogModulesUseCase {
  constructor(private readonly repository: SystemLogRepository) {}

  async execute(): Promise<string[]> {
    return this.repository.getModules()
  }
}
