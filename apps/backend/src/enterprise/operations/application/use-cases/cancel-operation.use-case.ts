import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import {
  InvalidOperationStatusTransitionError,
  OperationNotFoundError,
} from '../../domain/errors/operation.errors'
import { createOperationCancelledEvent } from '../../domain/events/operation.events'
import type { Operation } from '../../domain/operation.entity'
import { isValidStatusTransition } from '../../domain/operation.entity'
import type { OperationRepository } from '../../domain/operation.repository'

export interface CancelOperationInput {
  operationId: number
  reason?: string | null
}

export class CancelOperationUseCase {
  constructor(
    private readonly operationRepository: OperationRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: CancelOperationInput): Promise<Operation> {
    return this.uow.transaction(async (ctx) => {
      const operation = await this.operationRepository.txFindById(ctx, input.operationId)
      if (!operation) {
        throw new OperationNotFoundError(input.operationId)
      }

      if (!isValidStatusTransition(operation.status, 'Cancelada')) {
        throw new InvalidOperationStatusTransitionError(operation.status, 'Cancelada')
      }

      const now = new Date()
      const updated = await this.operationRepository.txUpdateStatus(
        ctx,
        input.operationId,
        'Cancelada',
        { cancelledAt: now, cancellationReason: input.reason ?? null }
      )

      if (!updated) {
        throw new OperationNotFoundError(input.operationId)
      }

      await this.eventBus.publish(
        createOperationCancelledEvent({
          operationId: updated.id,
          cancelledAt: now.toISOString(),
          reason: input.reason ?? null,
        })
      )

      return updated
    })
  }
}
