import {
  type OwnerExistsChecker,
  UploadAttachmentUseCase,
} from '@/shared/application/use-cases/upload-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort, UploadResult } from '@/shared/domain/ports/file-storage.port'
import type { TransactionContext, UnitOfWork } from '@/shared/domain/unit-of-work'
import type { SupplyRepository } from '../../../domain/supply/supply.repository'
import type {
  CreateSupplyAttachmentInput,
  ListSupplyAttachmentsOptions,
  SupplyAttachment,
} from '../../../domain/supply/supply-attachment.entity'
import type { SupplyAttachmentRepository } from '../../../domain/supply/supply-attachment.repository'

export interface UploadSupplyAttachmentInput {
  supplyId: number
  file: Blob
  description?: string
}

export class UploadSupplyAttachmentUseCase {
  private readonly genericUseCase: UploadAttachmentUseCase<
    SupplyAttachment,
    CreateSupplyAttachmentInput,
    ListSupplyAttachmentsOptions
  >

  private static readonly CONFIG: AttachmentConfig = {
    ownerIdField: 'supplyId',
    storageSubdirectory: 'supplies',
    entityName: 'Supply',
  }

  constructor(
    supplyRepository: SupplyRepository,
    attachmentRepository: SupplyAttachmentRepository,
    fileStorage: FileStoragePort,
    uow: UnitOfWork,
    eventBus: EventBus
  ) {
    const ownerChecker: OwnerExistsChecker = {
      exists: async (id: number) => {
        const supply = await supplyRepository.findById(id)
        return supply !== null
      },
      txExists: async (ctx: TransactionContext, id: number) => {
        const supply = await supplyRepository.txFindById(ctx, id)
        return supply !== null
      },
    }

    const createInputFn = (
      ownerId: number,
      uploadResult: UploadResult
    ): CreateSupplyAttachmentInput => ({
      supplyId: ownerId,
      filename: uploadResult.filename,
      originalFilename: uploadResult.originalFilename,
      filePath: uploadResult.filePath,
      fileSize: uploadResult.fileSize,
      contentType: uploadResult.contentType,
    })

    this.genericUseCase = new UploadAttachmentUseCase(
      ownerChecker,
      attachmentRepository,
      fileStorage,
      uow,
      eventBus,
      UploadSupplyAttachmentUseCase.CONFIG,
      createInputFn
    )
  }

  async execute(input: UploadSupplyAttachmentInput): Promise<SupplyAttachment> {
    return this.genericUseCase.execute({
      ownerId: input.supplyId,
      file: input.file,
      description: input.description,
    })
  }
}
