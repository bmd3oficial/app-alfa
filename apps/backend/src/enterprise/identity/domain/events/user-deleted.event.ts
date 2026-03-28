import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface UserDeletedPayload {
  userId: string
  email: string
  name: string
}

export const USER_DELETED_EVENT = 'user.deleted'

export function createUserDeletedEvent(payload: UserDeletedPayload): DomainEvent {
  return createDomainEvent(USER_DELETED_EVENT, payload.userId, payload)
}
