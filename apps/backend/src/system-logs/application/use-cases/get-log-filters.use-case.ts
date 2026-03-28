import type { ActivityLogRepository } from '../../domain/activity-log.repository'

export interface GetLogFiltersUseCaseResult {
  entities: string[]
  actions: string[]
}

/**
 * Use case to get available filter options for logs
 */
export class GetLogFiltersUseCase {
  constructor(private readonly activityLogRepository: ActivityLogRepository) {}

  async execute(): Promise<GetLogFiltersUseCaseResult> {
    const [entities, actions] = await Promise.all([
      this.activityLogRepository.getEntityTypes(),
      this.activityLogRepository.getActions(),
    ])

    return { entities, actions }
  }
}
