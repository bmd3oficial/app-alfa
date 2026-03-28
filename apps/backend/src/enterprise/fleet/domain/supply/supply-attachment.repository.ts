import type { AttachmentRepository } from '@/shared/domain/attachments'
import type {
  CreateSupplyAttachmentInput,
  ListSupplyAttachmentsOptions,
  SupplyAttachment,
} from './supply-attachment.entity'

export type SupplyAttachmentRepository = AttachmentRepository<
  SupplyAttachment,
  CreateSupplyAttachmentInput,
  ListSupplyAttachmentsOptions
>
