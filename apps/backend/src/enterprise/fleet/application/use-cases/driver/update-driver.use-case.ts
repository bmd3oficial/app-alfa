import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type { Driver, UpdateDriverData } from '../../../domain/driver/driver.entity'
import type { DriverRepository } from '../../../domain/driver/driver.repository'
import { DriverNotFoundError } from '../../../domain/driver/errors/driver-not-found.error'
import { DuplicateCNHError } from '../../../domain/driver/errors/duplicate-cnh.error'
import { DuplicateCPFError } from '../../../domain/driver/errors/duplicate-cpf.error'
import { createDriverUpdatedEvent } from '../../../domain/driver/events/driver-updated.event'
import { getCNHStatus } from '../../../domain/driver/value-objects/cnh-status.vo'

export class UpdateDriverUseCase {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly driverRepository: DriverRepository,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: { driverId: string; data: UpdateDriverData }): Promise<Driver> {
    return await this.uow.transaction(async (ctx) => {
      const existing = await this.driverRepository.txFindById(ctx, input.driverId)
      if (!existing) {
        throw new DriverNotFoundError(input.driverId)
      }

      if (input.data.cpf && input.data.cpf !== existing.cpf) {
        const duplicatedCPF = await this.driverRepository.txFindByCpf(ctx, input.data.cpf)
        if (duplicatedCPF) {
          throw new DuplicateCPFError(input.data.cpf)
        }
      }

      if (input.data.cnh && input.data.cnh !== existing.cnh) {
        const duplicatedCNH = await this.driverRepository.txFindByCnh(ctx, input.data.cnh)
        if (duplicatedCNH) {
          throw new DuplicateCNHError(input.data.cnh)
        }
      }

      const updateData: UpdateDriverData = { ...input.data }
      if (input.data.cnhValidUntil !== undefined) {
        updateData.cnhStatus = getCNHStatus(input.data.cnhValidUntil ?? null)
      }

      const updated = await this.driverRepository.txUpdate(ctx, input.driverId, updateData)

      await this.eventBus.publish(
        createDriverUpdatedEvent({
          driverId: updated.id,
          changes: input.data,
          updatedAt: updated.updatedAt,
        })
      )

      return updated
    })
  }
}
