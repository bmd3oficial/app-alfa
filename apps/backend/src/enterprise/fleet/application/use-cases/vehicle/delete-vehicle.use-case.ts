import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { VehicleNotFoundError } from '../../../domain/vehicle/errors/vehicle-not-found.error'
import { createVehicleDeletedEvent } from '../../../domain/vehicle/events/vehicle-deleted.event'
import type { VehicleRepository } from '../../../domain/vehicle/vehicle.repository'

export class DeleteVehicleUseCase {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly vehicleRepository: VehicleRepository,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: { vehicleId: string }): Promise<void> {
    return await this.uow.transaction(async (ctx) => {
      // Verificar se veículo existe
      const vehicle = await this.vehicleRepository.txFindById(ctx, input.vehicleId)
      if (!vehicle) {
        throw new VehicleNotFoundError(input.vehicleId)
      }

      // Soft delete
      await this.vehicleRepository.txDelete(ctx, input.vehicleId)

      // Publicar evento
      await this.eventBus.publish(
        createVehicleDeletedEvent({
          vehicleId: vehicle.id,
          placa: vehicle.plate,
          deletedAt: new Date(),
        })
      )
    })
  }
}
