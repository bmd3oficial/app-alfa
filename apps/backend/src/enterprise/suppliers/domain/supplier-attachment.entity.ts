import type {
  Attachment,
  CreateAttachmentInput,
  ListAttachmentsOptions,
  ListAttachmentsResult,
} from '@/shared/domain/attachments'

/**
 * Supplier Attachment domain entity.
 * Extends the generic Attachment interface with supplier-specific owner ID.
 */
export interface SupplierAttachment extends Attachment {
  supplierId: number
}

/**
 * Input for creating a supplier attachment.
 * Extends the generic CreateAttachmentInput with supplier ID.
 */
export interface CreateSupplierAttachmentInput extends CreateAttachmentInput {
  supplierId: number
}

/**
 * Options for listing supplier attachments.
 * Extends the generic ListAttachmentsOptions with supplier ID.
 */
export interface ListSupplierAttachmentsOptions extends ListAttachmentsOptions {
  supplierId: number
}

/**
 * Result of listing supplier attachments.
 */
export type ListSupplierAttachmentsResult = ListAttachmentsResult<SupplierAttachment>
