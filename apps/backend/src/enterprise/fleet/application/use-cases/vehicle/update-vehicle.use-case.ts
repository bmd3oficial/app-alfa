import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { DuplicatePlacaError } from '../../../domain/vehicle/errors/duplicate-placa.error'
import { VehicleNotFoundError } from '../../../domain/vehicle/errors/vehicle-not-found.error'
import { createVehicleUpdatedEvent } from '../../../domain/vehicle/events/vehicle-updated.event'
import { getDocumentStatus } from '../../../domain/vehicle/value-objects/document-status.vo'
import type { UpdateVehicleData, Vehicle } from '../../../domain/vehicle/vehicle.entity'
import type { VehicleRepository } from '../../../domain/vehicle/vehicle.repository'

export class UpdateVehicleUseCase {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly vehicleRepository: VehicleRepository,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: { vehicleId: string; data: UpdateVehicleData }): Promise<Vehicle> {
    return await this.uow.transaction(async (ctx) => {
      const existing = await this.vehicleRepository.txFindById(ctx, input.vehicleId)
      if (!existing) {
        throw new VehicleNotFoundError(input.vehicleId)
      }

      if (input.data.plate && input.data.plate !== existing.plate) {
        const duplicated = await this.vehicleRepository.txFindByPlate(ctx, input.data.plate)
        if (duplicated) {
          throw new DuplicatePlacaError(input.data.plate)
        }
      }

      const updateData: UpdateVehicleData = { ...input.data }
      if (input.data.ipvaValidUntil !== undefined) {
        updateData.ipvaStatus = getDocumentStatus(input.data.ipvaValidUntil ?? null)
      }
      if (input.data.anttValidUntil !== undefined) {
        updateData.anttStatus = getDocumentStatus(input.data.anttValidUntil ?? null)
      }
      if (input.data.tachographValidUntil !== undefined) {
        updateData.tachographStatus = getDocumentStatus(input.data.tachographValidUntil ?? null)
      }

      const updated = await this.vehicleRepository.txUpdate(ctx, input.vehicleId, updateData)

      await this.eventBus.publish(
        createVehicleUpdatedEvent({
          vehicleId: updated.id,
          changes: input.data,
          updatedAt: updated.updatedAt,
        })
      )

      return updated
    })
  }
}
