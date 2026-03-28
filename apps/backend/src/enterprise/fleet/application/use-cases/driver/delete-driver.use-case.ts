import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type { DriverRepository } from '../../../domain/driver/driver.repository'
import { DriverNotFoundError } from '../../../domain/driver/errors/driver-not-found.error'
import { createDriverDeletedEvent } from '../../../domain/driver/events/driver-deleted.event'

export class DeleteDriverUseCase {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly driverRepository: DriverRepository,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: { driverId: string }): Promise<void> {
    return await this.uow.transaction(async (ctx) => {
      const driver = await this.driverRepository.txFindById(ctx, input.driverId)
      if (!driver) {
        throw new DriverNotFoundError(input.driverId)
      }

      await this.driverRepository.txDelete(ctx, input.driverId)

      await this.eventBus.publish(
        createDriverDeletedEvent({
          driverId: driver.id,
          deletedAt: new Date(),
        })
      )
    })
  }
}
