import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { DuplicatePlacaError } from '../../../domain/vehicle/errors/duplicate-placa.error'
import { createVehicleCreatedEvent } from '../../../domain/vehicle/events/vehicle-created.event'
import { getDocumentStatus } from '../../../domain/vehicle/value-objects/document-status.vo'
import type { CreateVehicleData, Vehicle } from '../../../domain/vehicle/vehicle.entity'
import type { VehicleRepository } from '../../../domain/vehicle/vehicle.repository'

export class CreateVehicleUseCase {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly vehicleRepository: VehicleRepository,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: CreateVehicleData): Promise<Vehicle> {
    return await this.uow.transaction(async (ctx) => {
      const existing = await this.vehicleRepository.txFindByPlate(ctx, input.plate)
      if (existing) {
        throw new DuplicatePlacaError(input.plate)
      }

      const vehicleData: CreateVehicleData = {
        ...input,
        ipvaStatus: getDocumentStatus(input.ipvaValidUntil ?? null),
        anttStatus: getDocumentStatus(input.anttValidUntil ?? null),
        tachographStatus: getDocumentStatus(input.tachographValidUntil ?? null),
      }

      const vehicle = await this.vehicleRepository.txCreate(ctx, vehicleData)

      await this.eventBus.publish(
        createVehicleCreatedEvent({
          vehicleId: vehicle.id,
          placa: vehicle.plate,
          tipo: vehicle.type,
          modelo: vehicle.model,
          anoFabricacao: vehicle.manufactureYear,
          createdAt: vehicle.createdAt,
        })
      )

      return vehicle
    })
  }
}
