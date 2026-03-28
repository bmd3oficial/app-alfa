import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type {
  Attachment,
  CreateAttachmentInput,
  ListAttachmentsOptions,
  ListAttachmentsResult,
} from './attachment.entity'

export interface AttachmentRepository<
  TAttachment extends Attachment,
  TCreateInput extends CreateAttachmentInput,
  TListOptions extends ListAttachmentsOptions,
> {
  findById(id: number): Promise<TAttachment | null>
  findByOwner(options: TListOptions): Promise<ListAttachmentsResult<TAttachment>>
  countByOwner(ownerId: number): Promise<number>
  create(input: TCreateInput): Promise<TAttachment>
  delete(id: number): Promise<boolean>

  txFindById(ctx: TransactionContext, id: number): Promise<TAttachment | null>
  txCreate(ctx: TransactionContext, input: TCreateInput): Promise<TAttachment>
  txDelete(ctx: TransactionContext, id: number): Promise<boolean>
}
