import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface VehicleUpdatedPayload {
  vehicleId: string
  changes: Record<string, unknown>
  updatedAt: Date
}

export const VEHICLE_UPDATED_EVENT = 'vehicle.updated'

export function createVehicleUpdatedEvent(payload: VehicleUpdatedPayload): DomainEvent {
  return createDomainEvent(VEHICLE_UPDATED_EVENT, payload.vehicleId, payload)
}
