import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface DriverUpdatedPayload {
  driverId: string
  changes: Record<string, unknown>
  updatedAt: Date
}

export const DRIVER_UPDATED_EVENT = 'driver.updated'

export function createDriverUpdatedEvent(payload: DriverUpdatedPayload): DomainEvent {
  return createDomainEvent(DRIVER_UPDATED_EVENT, payload.driverId, payload)
}
