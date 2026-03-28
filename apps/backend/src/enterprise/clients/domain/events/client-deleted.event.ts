import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface ClientDeletedPayload {
  clientId: number
  companyName: string | null
}

export const CLIENT_DELETED_EVENT = 'client.deleted'

export function createClientDeletedEvent(payload: ClientDeletedPayload): DomainEvent {
  return createDomainEvent(CLIENT_DELETED_EVENT, String(payload.clientId), payload)
}
