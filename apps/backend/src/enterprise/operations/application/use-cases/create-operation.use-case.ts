import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { createOperationCreatedEvent } from '../../domain/events/operation.events'
import type { Operation } from '../../domain/operation.entity'
import type { OperationRepository } from '../../domain/operation.repository'

export interface CreateOperationInput {
  title: string
  description?: string | null
  plannedDate: Date
  driverId?: number | null
  vehicleId?: number | null
  clientId?: number | null
  contractId?: number | null
  route?: string | null
  origin?: string | null
  destination?: string | null
  notes?: string | null
}

export class CreateOperationUseCase {
  constructor(
    private readonly operationRepository: OperationRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: CreateOperationInput): Promise<Operation> {
    return this.uow.transaction(async (ctx) => {
      const operation = await this.operationRepository.txCreate(ctx, input)

      await this.eventBus.publish(
        createOperationCreatedEvent({
          operationId: operation.id,
          title: operation.title,
          status: operation.status,
          plannedDate: operation.plannedDate.toISOString(),
        })
      )

      return operation
    })
  }
}
