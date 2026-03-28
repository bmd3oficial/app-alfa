import type { DomainEvent } from '@/shared/domain/events/domain-event'
import { createDomainEvent } from '@/shared/domain/events/domain-event'

export const IMPLEMENT_UPDATED_EVENT = 'implement.updated'

export interface ImplementUpdatedPayload {
  readonly implementId: string
  readonly changes: Record<string, unknown>
}

export function createImplementUpdatedEvent(payload: ImplementUpdatedPayload): DomainEvent {
  return createDomainEvent(IMPLEMENT_UPDATED_EVENT, payload.implementId, payload)
}
