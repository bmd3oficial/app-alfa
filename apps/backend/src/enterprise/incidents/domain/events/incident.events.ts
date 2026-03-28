import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface IncidentCreatedPayload {
  incidentId: number
  incidentType: string
  driver: string
  location: string
  value: string | null
  description: string | null
  userId: string
}

export const INCIDENT_CREATED_EVENT = 'incident.created'

export function createIncidentCreatedEvent(payload: IncidentCreatedPayload): DomainEvent {
  return createDomainEvent(INCIDENT_CREATED_EVENT, String(payload.incidentId), payload)
}

export interface IncidentUpdatedPayload {
  incidentId: number
  changes: Record<string, unknown>
  userId: string
}

export const INCIDENT_UPDATED_EVENT = 'incident.updated'

export function createIncidentUpdatedEvent(payload: IncidentUpdatedPayload): DomainEvent {
  return createDomainEvent(INCIDENT_UPDATED_EVENT, String(payload.incidentId), payload)
}

export interface IncidentDeletedPayload {
  incidentId: number
  userId: string
}

export const INCIDENT_DELETED_EVENT = 'incident.deleted'

export function createIncidentDeletedEvent(payload: IncidentDeletedPayload): DomainEvent {
  return createDomainEvent(INCIDENT_DELETED_EVENT, String(payload.incidentId), payload)
}
