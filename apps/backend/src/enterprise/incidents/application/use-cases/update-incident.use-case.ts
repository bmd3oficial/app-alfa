import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { IncidentNotFoundError } from '../../domain/errors/incident.errors'
import { createIncidentUpdatedEvent } from '../../domain/events/incident.events'
import type { Incident, UpdateIncidentInput } from '../../domain/incident.entity'
import type { IncidentRepository } from '../../domain/incident.repository'

export interface UpdateIncidentUseCaseInput {
  incidentId: number
  data: UpdateIncidentInput
  userId: string
}

export class UpdateIncidentUseCase {
  constructor(
    private readonly incidentRepository: IncidentRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: UpdateIncidentUseCaseInput): Promise<Incident> {
    return this.uow.transaction(async (ctx) => {
      const existing = await this.incidentRepository.txFindById(ctx, input.incidentId)
      if (!existing) {
        throw new IncidentNotFoundError(input.incidentId)
      }

      const updated = await this.incidentRepository.txUpdate(ctx, input.incidentId, input.data)
      if (!updated) {
        throw new IncidentNotFoundError(input.incidentId)
      }

      await this.eventBus.publish(
        createIncidentUpdatedEvent({
          incidentId: updated.id,
          changes: input.data as unknown as Record<string, unknown>,
          userId: input.userId,
        })
      )

      return updated
    })
  }
}
