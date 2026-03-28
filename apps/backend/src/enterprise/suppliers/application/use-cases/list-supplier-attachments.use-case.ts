import {
  type ListAttachmentsInput,
  ListAttachmentsUseCase,
} from '@/shared/application/use-cases/list-attachments.use-case'
import type { ListAttachmentsResult } from '@/shared/domain/attachments'
import type {
  CreateSupplierAttachmentInput,
  ListSupplierAttachmentsOptions,
  SupplierAttachment,
} from '../../domain/supplier-attachment.entity'
import type { SupplierAttachmentRepository } from '../../domain/supplier-attachment.repository'

export interface ListSupplierAttachmentsInput {
  supplierId: number
  limit?: number
  offset?: number
}

export type ListSupplierAttachmentsResult = ListAttachmentsResult<SupplierAttachment>

/**
 * Supplier-specific list attachments use case.
 * Wraps the generic ListAttachmentsUseCase with supplier-specific configuration.
 */
export class ListSupplierAttachmentsUseCase {
  private readonly genericUseCase: ListAttachmentsUseCase<
    SupplierAttachment,
    CreateSupplierAttachmentInput,
    ListSupplierAttachmentsOptions
  >

  constructor(repository: SupplierAttachmentRepository) {
    const createOptionsFn = (input: ListAttachmentsInput): ListSupplierAttachmentsOptions => ({
      supplierId: input.ownerId,
      limit: input.limit ?? 50,
      offset: input.offset ?? 0,
    })

    this.genericUseCase = new ListAttachmentsUseCase(repository, createOptionsFn)
  }

  async execute(input: ListSupplierAttachmentsInput): Promise<ListSupplierAttachmentsResult> {
    return this.genericUseCase.execute({
      ownerId: input.supplierId,
      limit: input.limit,
      offset: input.offset,
    })
  }
}
