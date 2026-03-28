import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

// ============================================
// EVENT PAYLOADS
// ============================================

export interface MeasurementCreatedPayload {
  measurementId: number
  contractId: number | null
  userId: string
  client: string
  driver: string
  amountToPay: string
}

export interface MeasurementUpdatedPayload {
  measurementId: number
  contractId: number | null
  userId: string
  changes: Record<string, unknown>
  oldAmountToPay: string
  newAmountToPay: string
}

export interface MeasurementDeletedPayload {
  measurementId: number
  contractId: number | null
  userId: string
  amountToPay: string
}

// ============================================
// EVENT FACTORIES
// ============================================

/**
 * Creates a MeasurementCreated domain event.
 * Published when a new measurement is successfully created.
 */
export function createMeasurementCreatedEvent(payload: MeasurementCreatedPayload): DomainEvent {
  return createDomainEvent('measurement.created', String(payload.measurementId), payload)
}

/**
 * Creates a MeasurementUpdated domain event.
 * Published when a measurement is successfully updated.
 */
export function createMeasurementUpdatedEvent(payload: MeasurementUpdatedPayload): DomainEvent {
  return createDomainEvent('measurement.updated', String(payload.measurementId), payload)
}

/**
 * Creates a MeasurementDeleted domain event.
 * Published when a measurement is successfully deleted.
 */
export function createMeasurementDeletedEvent(payload: MeasurementDeletedPayload): DomainEvent {
  return createDomainEvent('measurement.deleted', String(payload.measurementId), payload)
}
