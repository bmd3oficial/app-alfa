import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface CnhExpiringPayload {
  driverId: string
  driverName: string
  cnh: string
  cnhValidUntil: Date
  daysUntilExpiration: number
}

export const DRIVER_CNH_EXPIRING_EVENT = 'driver.cnh-expiring'

export function createCnhExpiringEvent(payload: CnhExpiringPayload): DomainEvent {
  return createDomainEvent(DRIVER_CNH_EXPIRING_EVENT, payload.driverId, payload)
}

export { DRIVER_CNH_EXPIRING_EVENT as CNH_EXPIRING_EVENT }
export { createCnhExpiringEvent as createCNHExpiringEvent }
export type { CnhExpiringPayload as CNHExpiringPayload }
