import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { DuplicateChassisError } from '../../../domain/implement/errors/duplicate-chassis.error'
import { DuplicatePlacaError } from '../../../domain/implement/errors/duplicate-placa.error'
import { ImplementNotFoundError } from '../../../domain/implement/errors/implement-not-found.error'
import { createImplementUpdatedEvent } from '../../../domain/implement/events/implement-updated.event'
import type { Implement, UpdateImplementData } from '../../../domain/implement/implement.entity'
import type { ImplementRepository } from '../../../domain/implement/implement.repository'
import { getAnttStatus } from '../../../domain/implement/value-objects/antt-status.vo'
import { getIpvaStatus } from '../../../domain/implement/value-objects/ipva-status.vo'

export interface UpdateImplementInput {
  implementId: string
  data: UpdateImplementData
}

export class UpdateImplementUseCase {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly implementRepository: ImplementRepository,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: UpdateImplementInput): Promise<Implement> {
    return await this.uow.transaction(async (ctx) => {
      // Check if implement exists
      const existing = await this.implementRepository.txFindById(ctx, input.implementId)
      if (!existing) {
        throw new ImplementNotFoundError(input.implementId)
      }

      // Validate chassis uniqueness (only if changing)
      if (input.data.chassis && input.data.chassis !== existing.chassis) {
        const duplicateChassis = await this.implementRepository.txFindByChassis(
          ctx,
          input.data.chassis
        )
        if (duplicateChassis) {
          throw new DuplicateChassisError(input.data.chassis)
        }
      }

      if (input.data.plate !== undefined && input.data.plate !== existing.plate) {
        if (input.data.plate) {
          const duplicatePlate = await this.implementRepository.txFindByPlate(ctx, input.data.plate)
          if (duplicatePlate) {
            throw new DuplicatePlacaError(input.data.plate)
          }
        }
      }

      // Recalculate document statuses if dates are changing
      const updateData: UpdateImplementData = { ...input.data }

      if (input.data.ipvaValidUntil !== undefined) {
        updateData.ipvaStatus = getIpvaStatus(input.data.ipvaValidUntil ?? null)
      }

      if (input.data.anttValidUntil !== undefined) {
        updateData.anttStatus = getAnttStatus(input.data.anttValidUntil ?? null)
      }

      // Update implement
      const updated = await this.implementRepository.txUpdate(ctx, input.implementId, updateData)

      // Publish event
      await this.eventBus.publish(
        createImplementUpdatedEvent({
          implementId: updated.id.toString(),
          changes: input.data,
        })
      )

      return updated
    })
  }
}
