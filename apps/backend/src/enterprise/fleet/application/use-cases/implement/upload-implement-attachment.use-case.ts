import {
  type OwnerExistsChecker,
  UploadAttachmentUseCase,
} from '@/shared/application/use-cases/upload-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort, UploadResult } from '@/shared/domain/ports/file-storage.port'
import type { TransactionContext, UnitOfWork } from '@/shared/domain/unit-of-work'
import type { ImplementRepository } from '../../../domain/implement/implement.repository'
import type {
  CreateImplementAttachmentInput,
  ImplementAttachment,
  ListImplementAttachmentsOptions,
} from '../../../domain/implement/implement-attachment.entity'
import type { ImplementAttachmentRepository } from '../../../domain/implement/implement-attachment.repository'

export interface UploadImplementAttachmentInput {
  implementId: number
  file: Blob
  description?: string
}

export class UploadImplementAttachmentUseCase {
  private readonly genericUseCase: UploadAttachmentUseCase<
    ImplementAttachment,
    CreateImplementAttachmentInput,
    ListImplementAttachmentsOptions
  >

  private static readonly CONFIG: AttachmentConfig = {
    ownerIdField: 'implementId',
    storageSubdirectory: 'implements',
    entityName: 'Implement',
  }

  constructor(
    implementRepository: ImplementRepository,
    attachmentRepository: ImplementAttachmentRepository,
    fileStorage: FileStoragePort,
    uow: UnitOfWork,
    eventBus: EventBus
  ) {
    const ownerChecker: OwnerExistsChecker = {
      exists: async (id: number) => {
        const implement = await implementRepository.findById(String(id))
        return implement !== null
      },
      txExists: async (ctx: TransactionContext, id: number) => {
        const implement = await implementRepository.txFindById(ctx, String(id))
        return implement !== null
      },
    }

    const createInputFn = (
      ownerId: number,
      uploadResult: UploadResult
    ): CreateImplementAttachmentInput => ({
      implementId: ownerId,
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
      UploadImplementAttachmentUseCase.CONFIG,
      createInputFn
    )
  }

  async execute(input: UploadImplementAttachmentInput): Promise<ImplementAttachment> {
    return this.genericUseCase.execute({
      ownerId: input.implementId,
      file: input.file,
      description: input.description,
    })
  }
}
