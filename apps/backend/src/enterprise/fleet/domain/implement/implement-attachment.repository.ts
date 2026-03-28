import type { AttachmentRepository } from '@/shared/domain/attachments'
import type {
  CreateImplementAttachmentInput,
  ImplementAttachment,
  ListImplementAttachmentsOptions,
} from './implement-attachment.entity'

export type ImplementAttachmentRepository = AttachmentRepository<
  ImplementAttachment,
  CreateImplementAttachmentInput,
  ListImplementAttachmentsOptions
>
