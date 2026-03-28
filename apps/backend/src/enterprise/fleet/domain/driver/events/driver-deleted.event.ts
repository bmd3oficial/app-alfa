import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface DriverDeletedPayload {
  driverId: string
  deletedAt: Date
}

export const DRIVER_DELETED_EVENT = 'driver.deleted'

export function createDriverDeletedEvent(payload: DriverDeletedPayload): DomainEvent {
  return createDomainEvent(DRIVER_DELETED_EVENT, payload.driverId, payload)
}
