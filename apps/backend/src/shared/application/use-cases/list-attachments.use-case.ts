import type {
  Attachment,
  AttachmentRepository,
  CreateAttachmentInput,
  ListAttachmentsOptions,
  ListAttachmentsResult,
} from '@/shared/domain/attachments'

/**
 * Input for list attachments use case.
 */
export interface ListAttachmentsInput {
  ownerId: number
  limit?: number
  offset?: number
}

/**
 * Generic list attachments use case.
 *
 * @typeParam TAttachment - The specific attachment entity type
 * @typeParam TCreateInput - The create input type (includes owner ID)
 * @typeParam TListOptions - The list options type (includes owner ID)
 */
export class ListAttachmentsUseCase<
  TAttachment extends Attachment,
  TCreateInput extends CreateAttachmentInput,
  TListOptions extends ListAttachmentsOptions,
> {
  constructor(
    private readonly attachmentRepository: AttachmentRepository<
      TAttachment,
      TCreateInput,
      TListOptions
    >,
    private readonly createOptionsFn: (input: ListAttachmentsInput) => TListOptions
  ) {}

  async execute(input: ListAttachmentsInput): Promise<ListAttachmentsResult<TAttachment>> {
    const options = this.createOptionsFn(input)
    return this.attachmentRepository.findByOwner(options)
  }
}
