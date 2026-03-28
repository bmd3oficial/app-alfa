import type {
  Attachment,
  CreateAttachmentInput,
  ListAttachmentsOptions,
  ListAttachmentsResult,
} from '@/shared/domain/attachments'

export interface DriverAttachment extends Attachment {
  driverId: number
}

export interface CreateDriverAttachmentInput extends CreateAttachmentInput {
  driverId: number
}

export interface ListDriverAttachmentsOptions extends ListAttachmentsOptions {
  driverId: number
}

export type ListDriverAttachmentsResult = ListAttachmentsResult<DriverAttachment>
