import {
  type OwnerExistsChecker,
  UploadAttachmentUseCase,
} from '@/shared/application/use-cases/upload-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort, UploadResult } from '@/shared/domain/ports/file-storage.port'
import type { TransactionContext, UnitOfWork } from '@/shared/domain/unit-of-work'
import type { DriverRepository } from '../../../domain/driver/driver.repository'
import type {
  CreateDriverAttachmentInput,
  DriverAttachment,
  ListDriverAttachmentsOptions,
} from '../../../domain/driver/driver-attachment.entity'
import type { DriverAttachmentRepository } from '../../../domain/driver/driver-attachment.repository'

export interface UploadDriverAttachmentInput {
  driverId: number
  file: Blob
  description?: string
}

export class UploadDriverAttachmentUseCase {
  private readonly genericUseCase: UploadAttachmentUseCase<
    DriverAttachment,
    CreateDriverAttachmentInput,
    ListDriverAttachmentsOptions
  >

  private static readonly CONFIG: AttachmentConfig = {
    ownerIdField: 'driverId',
    storageSubdirectory: 'drivers',
    entityName: 'Driver',
  }

  constructor(
    driverRepository: DriverRepository,
    attachmentRepository: DriverAttachmentRepository,
    fileStorage: FileStoragePort,
    uow: UnitOfWork,
    eventBus: EventBus
  ) {
    const ownerChecker: OwnerExistsChecker = {
      exists: async (id: number) => {
        const driver = await driverRepository.findById(String(id))
        return driver !== null
      },
      txExists: async (ctx: TransactionContext, id: number) => {
        const driver = await driverRepository.txFindById(ctx, String(id))
        return driver !== null
      },
    }

    const createInputFn = (
      ownerId: number,
      uploadResult: UploadResult
    ): CreateDriverAttachmentInput => ({
      driverId: ownerId,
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
      UploadDriverAttachmentUseCase.CONFIG,
      createInputFn
    )
  }

  async execute(input: UploadDriverAttachmentInput): Promise<DriverAttachment> {
    return this.genericUseCase.execute({
      ownerId: input.driverId,
      file: input.file,
      description: input.description,
    })
  }
}
