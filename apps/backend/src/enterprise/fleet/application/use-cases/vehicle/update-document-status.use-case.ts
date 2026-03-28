import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { VehicleNotFoundError } from '../../../domain/vehicle/errors/vehicle-not-found.error'
import { createVehicleUpdatedEvent } from '../../../domain/vehicle/events/vehicle-updated.event'
import { getDocumentStatus } from '../../../domain/vehicle/value-objects/document-status.vo'
import type { UpdateVehicleData, Vehicle } from '../../../domain/vehicle/vehicle.entity'
import type { VehicleRepository } from '../../../domain/vehicle/vehicle.repository'

export interface UpdateDocumentStatusInput {
  vehicleId: string
  documentType: 'ipva' | 'antt' | 'tacografo'
  validUntil: Date | null
}

export class UpdateDocumentStatusUseCase {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly vehicleRepository: VehicleRepository,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: UpdateDocumentStatusInput): Promise<Vehicle> {
    return await this.uow.transaction(async (ctx) => {
      // Verificar se veículo existe
      const vehicle = await this.vehicleRepository.txFindById(ctx, input.vehicleId)
      if (!vehicle) {
        throw new VehicleNotFoundError(input.vehicleId)
      }

      // Calcular status baseado na data
      const status = getDocumentStatus(input.validUntil)

      // Montar update data baseado no tipo de documento
      const updateData: UpdateVehicleData = {}
      if (input.documentType === 'ipva') {
        updateData.ipvaValidUntil = input.validUntil
        updateData.ipvaStatus = status
      } else if (input.documentType === 'antt') {
        updateData.anttValidUntil = input.validUntil
        updateData.anttStatus = status
      } else if (input.documentType === 'tacografo') {
        updateData.tachographValidUntil = input.validUntil
        updateData.tachographStatus = status
      }

      // Atualizar veículo
      const updated = await this.vehicleRepository.txUpdate(ctx, input.vehicleId, updateData)

      // Publicar evento
      await this.eventBus.publish(
        createVehicleUpdatedEvent({
          vehicleId: updated.id,
          changes: { [input.documentType]: { validUntil: input.validUntil, status } },
          updatedAt: updated.updatedAt,
        })
      )

      return updated
    })
  }
}
