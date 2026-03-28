import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface ClientUpdatedPayload {
  clientId: number
  changes: Record<string, unknown>
}

export const CLIENT_UPDATED_EVENT = 'client.updated'

export function createClientUpdatedEvent(payload: ClientUpdatedPayload): DomainEvent {
  return createDomainEvent(CLIENT_UPDATED_EVENT, String(payload.clientId), payload)
}
