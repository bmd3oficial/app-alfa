import {
  type ListAttachmentsInput,
  ListAttachmentsUseCase,
} from '@/shared/application/use-cases/list-attachments.use-case'
import type { ListAttachmentsResult } from '@/shared/domain/attachments'
import type {
  ClientAttachment,
  CreateClientAttachmentInput,
  ListClientAttachmentsOptions,
} from '../../domain/client-attachment.entity'
import type { ClientAttachmentRepository } from '../../domain/client-attachment.repository'

export interface ListClientAttachmentsInput {
  clientId: number
  limit?: number
  offset?: number
}

export type ListClientAttachmentsResult = ListAttachmentsResult<ClientAttachment>

/**
 * Client-specific list attachments use case.
 * Wraps the generic ListAttachmentsUseCase with client-specific configuration.
 */
export class ListClientAttachmentsUseCase {
  private readonly genericUseCase: ListAttachmentsUseCase<
    ClientAttachment,
    CreateClientAttachmentInput,
    ListClientAttachmentsOptions
  >

  constructor(repository: ClientAttachmentRepository) {
    const createOptionsFn = (input: ListAttachmentsInput): ListClientAttachmentsOptions => ({
      clientId: input.ownerId,
      limit: input.limit ?? 50,
      offset: input.offset ?? 0,
    })

    this.genericUseCase = new ListAttachmentsUseCase(repository, createOptionsFn)
  }

  async execute(input: ListClientAttachmentsInput): Promise<ListClientAttachmentsResult> {
    return this.genericUseCase.execute({
      ownerId: input.clientId,
      limit: input.limit,
      offset: input.offset,
    })
  }
}
