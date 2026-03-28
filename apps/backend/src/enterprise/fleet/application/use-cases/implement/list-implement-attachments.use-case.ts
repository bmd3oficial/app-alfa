import {
  type ListAttachmentsInput,
  ListAttachmentsUseCase,
} from '@/shared/application/use-cases/list-attachments.use-case'
import type { ListAttachmentsResult } from '@/shared/domain/attachments'
import type {
  CreateImplementAttachmentInput,
  ImplementAttachment,
  ListImplementAttachmentsOptions,
} from '../../../domain/implement/implement-attachment.entity'
import type { ImplementAttachmentRepository } from '../../../domain/implement/implement-attachment.repository'

export interface ListImplementAttachmentsInput {
  implementId: number
  limit?: number
  offset?: number
}

export type ListImplementAttachmentsResult = ListAttachmentsResult<ImplementAttachment>

export class ListImplementAttachmentsUseCase {
  private readonly genericUseCase: ListAttachmentsUseCase<
    ImplementAttachment,
    CreateImplementAttachmentInput,
    ListImplementAttachmentsOptions
  >

  constructor(repository: ImplementAttachmentRepository) {
    const createOptionsFn = (input: ListAttachmentsInput): ListImplementAttachmentsOptions => ({
      implementId: input.ownerId,
      limit: input.limit ?? 50,
      offset: input.offset ?? 0,
    })

    this.genericUseCase = new ListAttachmentsUseCase(repository, createOptionsFn)
  }

  async execute(input: ListImplementAttachmentsInput): Promise<ListImplementAttachmentsResult> {
    return this.genericUseCase.execute({
      ownerId: input.implementId,
      limit: input.limit,
      offset: input.offset,
    })
  }
}
