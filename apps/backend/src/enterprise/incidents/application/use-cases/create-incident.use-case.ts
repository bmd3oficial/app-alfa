import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { createIncidentCreatedEvent } from '../../domain/events/incident.events'
import type { CreateIncidentInput, Incident } from '../../domain/incident.entity'
import type { IncidentRepository } from '../../domain/incident.repository'

export interface CreateIncidentUseCaseInput {
  incidentType: string
  customIncidentType?: string | null
  driver: string
  location: string
  cidade?: string | null
  cep?: string | null
  estado?: string | null
  date: string
  time: string
  status?: string
  description?: string | null
  value?: string | null
  userId: string
}

export class CreateIncidentUseCase {
  constructor(
    private readonly incidentRepository: IncidentRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: CreateIncidentUseCaseInput): Promise<Incident> {
    return this.uow.transaction(async (ctx) => {
      const createInput: CreateIncidentInput = {
        incidentType: input.incidentType,
        customIncidentType: input.customIncidentType ?? null,
        driver: input.driver,
        location: input.location,
        cidade: input.cidade ?? null,
        cep: input.cep ?? null,
        estado: input.estado ?? null,
        date: input.date,
        time: input.time,
        status: (input.status as CreateIncidentInput['status']) ?? 'Pendente',
        description: input.description ?? null,
        value: input.value ?? null,
        userId: input.userId,
      }

      const created = await this.incidentRepository.txCreate(ctx, createInput)

      await this.eventBus.publish(
        createIncidentCreatedEvent({
          incidentId: created.id,
          incidentType: created.incidentType,
          driver: created.driver,
          location: created.location,
          value: created.value,
          description: created.description,
          userId: created.userId,
        })
      )

      return created
    })
  }
}
