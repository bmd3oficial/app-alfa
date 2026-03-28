import type {
  Attachment,
  CreateAttachmentInput,
  ListAttachmentsOptions,
  ListAttachmentsResult,
} from '@/shared/domain/attachments'

export interface ImplementAttachment extends Attachment {
  implementId: number
}

export interface CreateImplementAttachmentInput extends CreateAttachmentInput {
  implementId: number
}

export interface ListImplementAttachmentsOptions extends ListAttachmentsOptions {
  implementId: number
}

export type ListImplementAttachmentsResult = ListAttachmentsResult<ImplementAttachment>
