import type { DomainEvent } from '@/shared/domain/events/domain-event'
import { EventTypes } from '@/shared/domain/events/event-types'

/**
 * Creates a login event
 */
export function createAuthLoginEvent(payload: {
  userId: string
  email: string
  ipAddress?: string
  userAgent?: string
}): DomainEvent {
  return {
    eventId: crypto.randomUUID(),
    eventName: EventTypes.AUTH_LOGIN,
    eventVersion: 1,
    aggregateId: payload.userId,
    occurredOn: new Date(),
    payload,
  }
}

/**
 * Creates a logout event
 */
export function createAuthLogoutEvent(payload: { userId: string; email?: string }): DomainEvent {
  return {
    eventId: crypto.randomUUID(),
    eventName: EventTypes.AUTH_LOGOUT,
    eventVersion: 1,
    aggregateId: payload.userId,
    occurredOn: new Date(),
    payload,
  }
}

/**
 * Creates a failed login event
 */
export function createAuthLoginFailedEvent(payload: {
  email: string
  reason: string
  ipAddress?: string
  userAgent?: string
}): DomainEvent {
  return {
    eventId: crypto.randomUUID(),
    eventName: EventTypes.AUTH_LOGIN_FAILED,
    eventVersion: 1,
    aggregateId: payload.email, // Use email as aggregate ID since user doesn't exist
    occurredOn: new Date(),
    payload,
  }
}

/**
 * Creates a password reset event (forgot password flow)
 */
export function createAuthPasswordResetEvent(payload: {
  userId: string
  email: string
  ipAddress?: string
}): DomainEvent {
  return {
    eventId: crypto.randomUUID(),
    eventName: EventTypes.AUTH_PASSWORD_RESET,
    eventVersion: 1,
    aggregateId: payload.userId,
    occurredOn: new Date(),
    payload,
  }
}

/**
 * Creates a password changed event (logged-in user changing their password)
 */
export function createAuthPasswordChangedEvent(payload: {
  userId: string
  email: string
  ipAddress?: string
}): DomainEvent {
  return {
    eventId: crypto.randomUUID(),
    eventName: EventTypes.AUTH_PASSWORD_CHANGED,
    eventVersion: 1,
    aggregateId: payload.userId,
    occurredOn: new Date(),
    payload,
  }
}
