import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { ValidationError } from '@/shared/errors/domain-error'
import type { IncidentRepository } from '../../domain/incident.repository'

export interface BulkDeleteIncidentsInput {
  incidentIds: number[]
}

export class BulkDeleteIncidentsUseCase {
  constructor(
    private readonly incidentRepository: IncidentRepository,
    private readonly uow: UnitOfWork
  ) {}

  async execute(input: BulkDeleteIncidentsInput): Promise<{ deletedCount: number }> {
    return this.uow.transaction(async (ctx) => {
      const deletedCount = await this.incidentRepository.txDeleteByIds(ctx, input.incidentIds)

      if (deletedCount !== input.incidentIds.length) {
        throw new ValidationError(
          `Expected to delete ${input.incidentIds.length} incidents, but only deleted ${deletedCount}`
        )
      }

      return { deletedCount }
    })
  }
}
