import type { DomainEvent } from '@/shared/domain/events/domain-event'
import { createDomainEvent } from '@/shared/domain/events/domain-event'
import { EventTypes } from '@/shared/domain/events/event-types'

export interface OperationCreatedPayload {
  operationId: number
  title: string
  status: string
  plannedDate: string
}

export interface OperationUpdatedPayload {
  operationId: number
  changes: Record<string, unknown>
}

export interface OperationStartedPayload {
  operationId: number
  startedAt: string
}

export interface OperationCompletedPayload {
  operationId: number
  completedAt: string
}

export interface OperationCancelledPayload {
  operationId: number
  cancelledAt: string
  reason: string | null
}

export function createOperationCreatedEvent(payload: OperationCreatedPayload): DomainEvent {
  return createDomainEvent(EventTypes.OPERATION_CREATED, String(payload.operationId), payload)
}

export function createOperationUpdatedEvent(payload: OperationUpdatedPayload): DomainEvent {
  return createDomainEvent(EventTypes.OPERATION_UPDATED, String(payload.operationId), payload)
}

export function createOperationStartedEvent(payload: OperationStartedPayload): DomainEvent {
  return createDomainEvent(EventTypes.OPERATION_STARTED, String(payload.operationId), payload)
}

export function createOperationCompletedEvent(payload: OperationCompletedPayload): DomainEvent {
  return createDomainEvent(EventTypes.OPERATION_COMPLETED, String(payload.operationId), payload)
}

export function createOperationCancelledEvent(payload: OperationCancelledPayload): DomainEvent {
  return createDomainEvent(EventTypes.OPERATION_CANCELLED, String(payload.operationId), payload)
}
