import {
  type ListAttachmentsInput,
  ListAttachmentsUseCase,
} from '@/shared/application/use-cases/list-attachments.use-case'
import type { ListAttachmentsResult } from '@/shared/domain/attachments'
import type {
  CreateDriverAttachmentInput,
  DriverAttachment,
  ListDriverAttachmentsOptions,
} from '../../../domain/driver/driver-attachment.entity'
import type { DriverAttachmentRepository } from '../../../domain/driver/driver-attachment.repository'

export interface ListDriverAttachmentsInput {
  driverId: number
  limit?: number
  offset?: number
}

export type ListDriverAttachmentsResult = ListAttachmentsResult<DriverAttachment>

export class ListDriverAttachmentsUseCase {
  private readonly genericUseCase: ListAttachmentsUseCase<
    DriverAttachment,
    CreateDriverAttachmentInput,
    ListDriverAttachmentsOptions
  >

  constructor(repository: DriverAttachmentRepository) {
    const createOptionsFn = (input: ListAttachmentsInput): ListDriverAttachmentsOptions => ({
      driverId: input.ownerId,
      limit: input.limit ?? 50,
      offset: input.offset ?? 0,
    })

    this.genericUseCase = new ListAttachmentsUseCase(repository, createOptionsFn)
  }

  async execute(input: ListDriverAttachmentsInput): Promise<ListDriverAttachmentsResult> {
    return this.genericUseCase.execute({
      ownerId: input.driverId,
      limit: input.limit,
      offset: input.offset,
    })
  }
}
