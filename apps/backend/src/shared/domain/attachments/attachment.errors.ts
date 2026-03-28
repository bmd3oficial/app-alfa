import { ForbiddenError, NotFoundError } from '@/shared/errors/domain-error'

/**
 * Error thrown when an attachment is not found.
 */
export class AttachmentNotFoundError extends NotFoundError {
  constructor(entityName: string, attachmentId: number) {
    super(`${entityName}Attachment`, String(attachmentId))
    this.name = 'AttachmentNotFoundError'
  }
}

/**
 * Error thrown when an attachment exists but belongs to a different owner.
 * This is a security error - the user is trying to access an attachment they don't own.
 */
export class AttachmentOwnerMismatchError extends ForbiddenError {
  constructor(entityName: string, attachmentId: number, ownerId: number) {
    super(`Attachment ${attachmentId} does not belong to ${entityName} ${ownerId}`)
    this.name = 'AttachmentOwnerMismatchError'
  }
}
