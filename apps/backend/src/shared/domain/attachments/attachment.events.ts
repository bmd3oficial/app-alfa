import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

/**
 * Payload for attachment uploaded event.
 */
export interface AttachmentUploadedPayload {
  attachmentId: number
  ownerId: number
  ownerType: string
  filename: string
  originalFilename: string
  fileSize: number
  contentType: string
}

/**
 * Payload for attachment deleted event.
 */
export interface AttachmentDeletedPayload {
  attachmentId: number
  ownerId: number
  ownerType: string
  filename: string
}

/**
 * Creates an attachment uploaded domain event.
 *
 * @param ownerType - The type of owner (e.g., 'supplier', 'client')
 * @param payload - The event payload
 * @returns A domain event
 */
export function createAttachmentUploadedEvent(
  ownerType: string,
  payload: AttachmentUploadedPayload
): DomainEvent {
  return createDomainEvent(`${ownerType}.attachment_uploaded`, String(payload.ownerId), payload)
}

/**
 * Creates an attachment deleted domain event.
 *
 * @param ownerType - The type of owner (e.g., 'supplier', 'client')
 * @param payload - The event payload
 * @returns A domain event
 */
export function createAttachmentDeletedEvent(
  ownerType: string,
  payload: AttachmentDeletedPayload
): DomainEvent {
  return createDomainEvent(`${ownerType}.attachment_deleted`, String(payload.ownerId), payload)
}
