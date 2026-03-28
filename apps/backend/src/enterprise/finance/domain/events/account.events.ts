import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface AccountCreatedPayload {
  accountId: number
  accountType: string
  value: string
  provider: string
  userId: string
}

export const ACCOUNT_CREATED_EVENT = 'finance.account_created'

export function createAccountCreatedEvent(payload: AccountCreatedPayload): DomainEvent {
  return createDomainEvent(ACCOUNT_CREATED_EVENT, String(payload.accountId), payload)
}

export interface AccountUpdatedPayload {
  accountId: number
  changes: Record<string, unknown>
  userId: string
}

export const ACCOUNT_UPDATED_EVENT = 'finance.account_updated'

export function createAccountUpdatedEvent(payload: AccountUpdatedPayload): DomainEvent {
  return createDomainEvent(ACCOUNT_UPDATED_EVENT, String(payload.accountId), payload)
}

export interface AccountDeletedPayload {
  accountId: number
  userId: string
}

export const ACCOUNT_DELETED_EVENT = 'finance.account_deleted'

export function createAccountDeletedEvent(payload: AccountDeletedPayload): DomainEvent {
  return createDomainEvent(ACCOUNT_DELETED_EVENT, String(payload.accountId), payload)
}

export interface AccountMarkedAsPaidPayload {
  accountId: number
  paidAt: string
  userId: string
}

export const ACCOUNT_MARKED_AS_PAID_EVENT = 'finance.account_marked_as_paid'

export function createAccountMarkedAsPaidEvent(payload: AccountMarkedAsPaidPayload): DomainEvent {
  return createDomainEvent(ACCOUNT_MARKED_AS_PAID_EVENT, String(payload.accountId), payload)
}
