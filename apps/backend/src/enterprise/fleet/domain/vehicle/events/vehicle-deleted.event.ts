import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface VehicleDeletedPayload {
  vehicleId: string
  placa: string
  deletedAt: Date
}

export const VEHICLE_DELETED_EVENT = 'vehicle.deleted'

export function createVehicleDeletedEvent(payload: VehicleDeletedPayload): DomainEvent {
  return createDomainEvent(VEHICLE_DELETED_EVENT, payload.vehicleId, payload)
}
