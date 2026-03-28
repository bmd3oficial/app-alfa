import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import {
  InvalidOperationStatusTransitionError,
  OperationNotFoundError,
} from '../../domain/errors/operation.errors'
import { createOperationCompletedEvent } from '../../domain/events/operation.events'
import type { Operation } from '../../domain/operation.entity'
import { isValidStatusTransition } from '../../domain/operation.entity'
import type { OperationRepository } from '../../domain/operation.repository'

export interface CompleteOperationInput {
  operationId: number
}

export class CompleteOperationUseCase {
  constructor(
    private readonly operationRepository: OperationRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: CompleteOperationInput): Promise<Operation> {
    return this.uow.transaction(async (ctx) => {
      const operation = await this.operationRepository.txFindById(ctx, input.operationId)
      if (!operation) {
        throw new OperationNotFoundError(input.operationId)
      }

      if (!isValidStatusTransition(operation.status, 'Concluída')) {
        throw new InvalidOperationStatusTransitionError(operation.status, 'Concluída')
      }

      const now = new Date()
      const updated = await this.operationRepository.txUpdateStatus(
        ctx,
        input.operationId,
        'Concluída',
        { completedAt: now }
      )

      if (!updated) {
        throw new OperationNotFoundError(input.operationId)
      }

      await this.eventBus.publish(
        createOperationCompletedEvent({
          operationId: updated.id,
          completedAt: now.toISOString(),
        })
      )

      return updated
    })
  }
}
