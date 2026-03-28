import type {
  Attachment,
  CreateAttachmentInput,
  ListAttachmentsOptions,
  ListAttachmentsResult,
} from '@/shared/domain/attachments'

export interface SupplyAttachment extends Attachment {
  supplyId: number
}

export interface CreateSupplyAttachmentInput extends CreateAttachmentInput {
  supplyId: number
}

export interface ListSupplyAttachmentsOptions extends ListAttachmentsOptions {
  supplyId: number
}

export type ListSupplyAttachmentsResult = ListAttachmentsResult<SupplyAttachment>
