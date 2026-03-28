import type {
  Attachment,
  CreateAttachmentInput,
  ListAttachmentsOptions,
  ListAttachmentsResult,
} from '@/shared/domain/attachments'

/**
 * Client Attachment domain entity.
 * Extends the generic Attachment with client-specific owner field.
 */
export interface ClientAttachment extends Attachment {
  clientId: number
}

/**
 * Input for creating a client attachment.
 * Extends generic input with client-specific owner field.
 */
export interface CreateClientAttachmentInput extends CreateAttachmentInput {
  clientId: number
}

/**
 * Options for listing client attachments.
 * Extends generic options with client-specific owner field.
 */
export interface ListClientAttachmentsOptions extends ListAttachmentsOptions {
  clientId: number
}

/**
 * Result of listing client attachments.
 */
export type ListClientAttachmentsResult = ListAttachmentsResult<ClientAttachment>
