import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { ImplementNotFoundError } from '../../../domain/implement/errors/implement-not-found.error'
import { createImplementDeletedEvent } from '../../../domain/implement/events/implement-deleted.event'
import type { ImplementRepository } from '../../../domain/implement/implement.repository'

export interface DeleteImplementInput {
  implementId: string
}

export class DeleteImplementUseCase {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly implementRepository: ImplementRepository,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: DeleteImplementInput): Promise<void> {
    return await this.uow.transaction(async (ctx) => {
      // Check if implement exists
      const existing = await this.implementRepository.txFindById(ctx, input.implementId)
      if (!existing) {
        throw new ImplementNotFoundError(input.implementId)
      }

      // Soft delete (sets status to 'Inativo')
      await this.implementRepository.txDelete(ctx, input.implementId)

      // Publish event
      await this.eventBus.publish(
        createImplementDeletedEvent({
          implementId: input.implementId,
          chassi: existing.chassis,
        })
      )
    })
  }
}
