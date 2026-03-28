import type { AttachmentRepository } from '@/shared/domain/attachments'
import type {
  ClientAttachment,
  CreateClientAttachmentInput,
  ListClientAttachmentsOptions,
} from './client-attachment.entity'

/**
 * Repository interface for client attachments.
 * Extends the generic AttachmentRepository with client-specific types.
 */
export type ClientAttachmentRepository = AttachmentRepository<
  ClientAttachment,
  CreateClientAttachmentInput,
  ListClientAttachmentsOptions
>
