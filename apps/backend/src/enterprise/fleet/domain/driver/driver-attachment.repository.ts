import type { AttachmentRepository } from '@/shared/domain/attachments'
import type {
  CreateDriverAttachmentInput,
  DriverAttachment,
  ListDriverAttachmentsOptions,
} from './driver-attachment.entity'

export type DriverAttachmentRepository = AttachmentRepository<
  DriverAttachment,
  CreateDriverAttachmentInput,
  ListDriverAttachmentsOptions
>
