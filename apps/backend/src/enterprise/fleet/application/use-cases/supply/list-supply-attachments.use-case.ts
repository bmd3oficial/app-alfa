import {
  type ListAttachmentsInput,
  ListAttachmentsUseCase,
} from '@/shared/application/use-cases/list-attachments.use-case'
import type { ListAttachmentsResult } from '@/shared/domain/attachments'
import type {
  CreateSupplyAttachmentInput,
  ListSupplyAttachmentsOptions,
  SupplyAttachment,
} from '../../../domain/supply/supply-attachment.entity'
import type { SupplyAttachmentRepository } from '../../../domain/supply/supply-attachment.repository'

export interface ListSupplyAttachmentsInput {
  supplyId: number
  limit?: number
  offset?: number
}

export type ListSupplyAttachmentsResult = ListAttachmentsResult<SupplyAttachment>

export class ListSupplyAttachmentsUseCase {
  private readonly genericUseCase: ListAttachmentsUseCase<
    SupplyAttachment,
    CreateSupplyAttachmentInput,
    ListSupplyAttachmentsOptions
  >

  constructor(repository: SupplyAttachmentRepository) {
    const createOptionsFn = (input: ListAttachmentsInput): ListSupplyAttachmentsOptions => ({
      supplyId: input.ownerId,
      limit: input.limit ?? 50,
      offset: input.offset ?? 0,
    })

    this.genericUseCase = new ListAttachmentsUseCase(repository, createOptionsFn)
  }

  async execute(input: ListSupplyAttachmentsInput): Promise<ListSupplyAttachmentsResult> {
    return this.genericUseCase.execute({
      ownerId: input.supplyId,
      limit: input.limit,
      offset: input.offset,
    })
  }
}
