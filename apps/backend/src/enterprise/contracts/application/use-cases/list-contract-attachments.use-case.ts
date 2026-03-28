import {
  type ListAttachmentsInput,
  ListAttachmentsUseCase,
} from '@/shared/application/use-cases/list-attachments.use-case'
import type { ListAttachmentsResult } from '@/shared/domain/attachments'
import type {
  ContractAttachment,
  CreateContractAttachmentInput,
  ListContractAttachmentsOptions,
} from '../../domain/contract-attachment.entity'
import type { ContractAttachmentRepository } from '../../domain/contract-attachment.repository'

/**
 * Input for list contract attachments use case.
 */
export interface ListContractAttachmentsInput {
  contractId: number
  limit?: number
  offset?: number
}

/**
 * Result type for list contract attachments.
 */
export type ListContractAttachmentsResult = ListAttachmentsResult<ContractAttachment>

/**
 * Contract-specific list attachments use case.
 * Wraps the generic ListAttachmentsUseCase with contract-specific configuration.
 */
export class ListContractAttachmentsUseCase {
  private readonly genericUseCase: ListAttachmentsUseCase<
    ContractAttachment,
    CreateContractAttachmentInput,
    ListContractAttachmentsOptions
  >

  constructor(repository: ContractAttachmentRepository) {
    // Function to create contract-specific options from generic input
    const createOptionsFn = (input: ListAttachmentsInput): ListContractAttachmentsOptions => ({
      contractId: input.ownerId,
      limit: input.limit ?? 50,
      offset: input.offset ?? 0,
    })

    this.genericUseCase = new ListAttachmentsUseCase(repository, createOptionsFn)
  }

  async execute(input: ListContractAttachmentsInput): Promise<ListContractAttachmentsResult> {
    return this.genericUseCase.execute({
      ownerId: input.contractId,
      limit: input.limit,
      offset: input.offset,
    })
  }
}
