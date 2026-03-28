import type { DomainEvent } from '@/shared/domain/events/domain-event'
import { createDomainEvent } from '@/shared/domain/events/domain-event'

export const IMPLEMENT_CREATED_EVENT = 'implement.created'

export interface ImplementCreatedPayload {
  readonly implementId: string
  readonly chassi: string
  readonly tipo?: string | null
}

export function createImplementCreatedEvent(payload: ImplementCreatedPayload): DomainEvent {
  return createDomainEvent(IMPLEMENT_CREATED_EVENT, payload.implementId, payload)
}
