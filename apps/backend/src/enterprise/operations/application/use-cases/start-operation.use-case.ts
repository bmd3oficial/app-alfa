import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import {
  InvalidOperationStatusTransitionError,
  OperationNotFoundError,
} from '../../domain/errors/operation.errors'
import { createOperationStartedEvent } from '../../domain/events/operation.events'
import type { Operation } from '../../domain/operation.entity'
import { isValidStatusTransition } from '../../domain/operation.entity'
import type { OperationRepository } from '../../domain/operation.repository'

export interface StartOperationInput {
  operationId: number
}

export class StartOperationUseCase {
  constructor(
    private readonly operationRepository: OperationRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: StartOperationInput): Promise<Operation> {
    return this.uow.transaction(async (ctx) => {
      const operation = await this.operationRepository.txFindById(ctx, input.operationId)
      if (!operation) {
        throw new OperationNotFoundError(input.operationId)
      }

      if (!isValidStatusTransition(operation.status, 'Em Andamento')) {
        throw new InvalidOperationStatusTransitionError(operation.status, 'Em Andamento')
      }

      const now = new Date()
      const updated = await this.operationRepository.txUpdateStatus(
        ctx,
        input.operationId,
        'Em Andamento',
        { startedAt: now }
      )

      if (!updated) {
        throw new OperationNotFoundError(input.operationId)
      }

      await this.eventBus.publish(
        createOperationStartedEvent({
          operationId: updated.id,
          startedAt: now.toISOString(),
        })
      )

      return updated
    })
  }
}
