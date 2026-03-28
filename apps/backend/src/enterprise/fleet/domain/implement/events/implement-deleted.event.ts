import type { DomainEvent } from '@/shared/domain/events/domain-event'
import { createDomainEvent } from '@/shared/domain/events/domain-event'

export const IMPLEMENT_DELETED_EVENT = 'implement.deleted'

export interface ImplementDeletedPayload {
  readonly implementId: string
  readonly chassi: string
}

export function createImplementDeletedEvent(payload: ImplementDeletedPayload): DomainEvent {
  return createDomainEvent(IMPLEMENT_DELETED_EVENT, payload.implementId, payload)
}
