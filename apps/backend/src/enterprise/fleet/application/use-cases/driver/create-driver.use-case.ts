import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type { CreateDriverData, Driver } from '../../../domain/driver/driver.entity'
import type { DriverRepository } from '../../../domain/driver/driver.repository'
import { DuplicateCNHError } from '../../../domain/driver/errors/duplicate-cnh.error'
import { DuplicateCPFError } from '../../../domain/driver/errors/duplicate-cpf.error'
import { createDriverCreatedEvent } from '../../../domain/driver/events/driver-created.event'
import { getCNHStatus } from '../../../domain/driver/value-objects/cnh-status.vo'

export class CreateDriverUseCase {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly driverRepository: DriverRepository,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: CreateDriverData): Promise<Driver> {
    return await this.uow.transaction(async (ctx) => {
      const existingCPF = await this.driverRepository.txFindByCpf(ctx, input.cpf)
      if (existingCPF) {
        throw new DuplicateCPFError(input.cpf)
      }

      const existingCNH = await this.driverRepository.txFindByCnh(ctx, input.cnh)
      if (existingCNH) {
        throw new DuplicateCNHError(input.cnh)
      }

      const driverData: CreateDriverData = {
        ...input,
        cnhStatus: getCNHStatus(input.cnhValidUntil),
      }

      const driver = await this.driverRepository.txCreate(ctx, driverData)

      await this.eventBus.publish(
        createDriverCreatedEvent({
          driverId: driver.id,
          name: driver.name,
          cpf: driver.cpf,
          cnh: driver.cnh,
          cnhCategory: driver.cnhCategory,
          createdAt: driver.createdAt,
        })
      )

      return driver
    })
  }
}
