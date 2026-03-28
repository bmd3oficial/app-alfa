import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface VehicleCreatedPayload {
  vehicleId: string
  placa: string
  tipo: string
  modelo: string
  anoFabricacao: number
  createdAt: Date
}

export const VEHICLE_CREATED_EVENT = 'vehicle.created'

export function createVehicleCreatedEvent(payload: VehicleCreatedPayload): DomainEvent {
  return createDomainEvent(VEHICLE_CREATED_EVENT, payload.vehicleId, payload)
}
