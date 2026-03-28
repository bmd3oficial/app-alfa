import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface DriverCreatedPayload {
  driverId: string
  name: string
  cpf: string
  cnh: string
  cnhCategory: string
  createdAt: Date
}

export const DRIVER_CREATED_EVENT = 'driver.created'

export function createDriverCreatedEvent(payload: DriverCreatedPayload): DomainEvent {
  return createDomainEvent(DRIVER_CREATED_EVENT, payload.driverId, payload)
}
