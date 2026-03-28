import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface UserCreatedPayload {
  userId: string
  email: string
  name: string
}

export const USER_CREATED_EVENT = 'user.created'

export function createUserCreatedEvent(payload: UserCreatedPayload): DomainEvent {
  return createDomainEvent(USER_CREATED_EVENT, payload.userId, payload)
}
