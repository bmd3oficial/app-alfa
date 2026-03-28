import type { SystemLogRepository } from '@/system-logs/domain//system-log.repository'
import type {
  ListSystemLogsInput,
  ListSystemLogsResult,
} from '@/system-logs/domain/system-log.entity'
export class ListSystemLogsUseCase {
  constructor(private readonly repository: SystemLogRepository) {}

  async execute(input: ListSystemLogsInput = {}): Promise<ListSystemLogsResult> {
    return this.repository.findAll({
      limit: input.limit ?? 50,
      offset: input.offset ?? 0,
      userId: input.userId,
      action: input.action,
      module: input.module,
      entityType: input.entityType,
      entityId: input.entityId,
      from: input.from,
      to: input.to,
    })
  }
}
