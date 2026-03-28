import type {
  ListActivityLogsInput,
  ListActivityLogsResult,
} from '../../domain/activity-log.entity'
import type { ActivityLogRepository } from '../../domain/activity-log.repository'

export interface ListActivityLogsUseCaseInput {
  limit?: number
  offset?: number
  entity?: string
  action?: string
  entityId?: string
  from?: string // ISO date string
  to?: string // ISO date string
}

export class ListActivityLogsUseCase {
  constructor(private readonly activityLogRepository: ActivityLogRepository) {}

  async execute(input: ListActivityLogsUseCaseInput): Promise<ListActivityLogsResult> {
    const repositoryInput: ListActivityLogsInput = {
      limit: input.limit,
      offset: input.offset,
      entity: input.entity,
      action: input.action,
      entityId: input.entityId,
      from: input.from ? new Date(input.from) : undefined,
      to: input.to ? new Date(input.to) : undefined,
    }

    return this.activityLogRepository.findAll(repositoryInput)
  }
}
