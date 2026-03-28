import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface DocumentExpiringPayload {
  vehicleId: string
  placa: string
  documentType: 'ipva' | 'antt' | 'tacografo'
  validUntil: Date
  daysUntilExpiration: number
}

export const DOCUMENT_EXPIRING_EVENT = 'document.expiring'

export function createDocumentExpiringEvent(payload: DocumentExpiringPayload): DomainEvent {
  return createDomainEvent(DOCUMENT_EXPIRING_EVENT, payload.vehicleId, payload)
}
