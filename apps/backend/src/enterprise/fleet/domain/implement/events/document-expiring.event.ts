import type { DomainEvent } from '@/shared/domain/events/domain-event'
import { createDomainEvent } from '@/shared/domain/events/domain-event'

export const DOCUMENT_EXPIRING_EVENT = 'implement.document.expiring'

export interface DocumentExpiringPayload {
  readonly implementId: string
  readonly chassi: string
  readonly documentType: 'ipva' | 'antt'
  readonly expiresAt: Date
  readonly daysUntilExpiration: number
}

export function createDocumentExpiringEvent(payload: DocumentExpiringPayload): DomainEvent {
  return createDomainEvent(DOCUMENT_EXPIRING_EVENT, payload.implementId, payload)
}
