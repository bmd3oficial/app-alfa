import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { IncidentNotFoundError } from '../../domain/errors/incident.errors'
import { createIncidentDeletedEvent } from '../../domain/events/incident.events'
import type { IncidentRepository } from '../../domain/incident.repository'

export interface DeleteIncidentInput {
  incidentId: number
  userId: string
}

export class DeleteIncidentUseCase {
  constructor(
    private readonly incidentRepository: IncidentRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: DeleteIncidentInput): Promise<{ success: boolean }> {
    return this.uow.transaction(async (ctx) => {
      const existing = await this.incidentRepository.txFindById(ctx, input.incidentId)
      if (!existing) {
        throw new IncidentNotFoundError(input.incidentId)
      }

      const deleted = await this.incidentRepository.txDelete(ctx, input.incidentId)
      if (!deleted) {
        throw new IncidentNotFoundError(input.incidentId)
      }

      await this.eventBus.publish(
        createIncidentDeletedEvent({
          incidentId: input.incidentId,
          userId: input.userId,
        })
      )

      return { success: true }
    })
  }
}
