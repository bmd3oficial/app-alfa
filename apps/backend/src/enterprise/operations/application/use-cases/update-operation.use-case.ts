import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { OperationNotFoundError } from '../../domain/errors/operation.errors'
import { createOperationUpdatedEvent } from '../../domain/events/operation.events'
import type { Operation } from '../../domain/operation.entity'
import type { OperationRepository, UpdateOperationInput } from '../../domain/operation.repository'

export interface UpdateOperationUseCaseInput {
  operationId: number
  data: UpdateOperationInput
}

export class UpdateOperationUseCase {
  constructor(
    private readonly operationRepository: OperationRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: UpdateOperationUseCaseInput): Promise<Operation> {
    return this.uow.transaction(async (ctx) => {
      const existing = await this.operationRepository.txFindById(ctx, input.operationId)
      if (!existing) {
        throw new OperationNotFoundError(input.operationId)
      }

      const updated = await this.operationRepository.txUpdate(ctx, input.operationId, input.data)
      if (!updated) {
        throw new OperationNotFoundError(input.operationId)
      }

      await this.eventBus.publish(
        createOperationUpdatedEvent({
          operationId: updated.id,
          changes: input.data as Record<string, unknown>,
        })
      )

      return updated
    })
  }
}
