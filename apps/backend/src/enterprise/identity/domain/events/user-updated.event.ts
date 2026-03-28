import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface UserUpdatedPayload {
  userId: string
  changes: object
}

export const USER_UPDATED_EVENT = 'user.updated'

export function createUserUpdatedEvent(payload: UserUpdatedPayload): DomainEvent {
  return createDomainEvent(USER_UPDATED_EVENT, payload.userId, payload)
}
