import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface ClientCreatedPayload {
  clientId: number
  companyName: string | null
  taxId: string | null
}

export const CLIENT_CREATED_EVENT = 'client.created'

export function createClientCreatedEvent(payload: ClientCreatedPayload): DomainEvent {
  return createDomainEvent(CLIENT_CREATED_EVENT, String(payload.clientId), payload)
}
