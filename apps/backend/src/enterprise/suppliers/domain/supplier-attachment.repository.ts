import type { AttachmentRepository } from '@/shared/domain/attachments'
import type {
  CreateSupplierAttachmentInput,
  ListSupplierAttachmentsOptions,
  SupplierAttachment,
} from './supplier-attachment.entity'

/**
 * Repository interface for supplier attachments.
 * Extends the generic AttachmentRepository with supplier-specific types.
 */
export type SupplierAttachmentRepository = AttachmentRepository<
  SupplierAttachment,
  CreateSupplierAttachmentInput,
  ListSupplierAttachmentsOptions
>
