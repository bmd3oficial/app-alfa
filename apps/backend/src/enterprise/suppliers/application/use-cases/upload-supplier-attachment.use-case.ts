import {
  type OwnerExistsChecker,
  UploadAttachmentUseCase,
} from '@/shared/application/use-cases/upload-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort, UploadResult } from '@/shared/domain/ports/file-storage.port'
import type { TransactionContext, UnitOfWork } from '@/shared/domain/unit-of-work'
import type { SupplierRepository } from '../../domain/supplier.repository'
import type {
  CreateSupplierAttachmentInput,
  ListSupplierAttachmentsOptions,
  SupplierAttachment,
} from '../../domain/supplier-attachment.entity'
import type { SupplierAttachmentRepository } from '../../domain/supplier-attachment.repository'

export interface UploadSupplierAttachmentInput {
  supplierId: number
  file: Blob
  description?: string
}

/**
 * Supplier-specific upload attachment use case.
 * Wraps the generic UploadAttachmentUseCase with supplier-specific configuration.
 */
export class UploadSupplierAttachmentUseCase {
  private readonly genericUseCase: UploadAttachmentUseCase<
    SupplierAttachment,
    CreateSupplierAttachmentInput,
    ListSupplierAttachmentsOptions
  >

  private static readonly CONFIG: AttachmentConfig = {
    ownerIdField: 'supplierId',
    storageSubdirectory: 'suppliers',
    entityName: 'Supplier',
  }

  constructor(
    supplierRepository: SupplierRepository,
    attachmentRepository: SupplierAttachmentRepository,
    fileStorage: FileStoragePort,
    uow: UnitOfWork,
    eventBus: EventBus
  ) {
    const ownerChecker: OwnerExistsChecker = {
      exists: async (id: number) => {
        const supplier = await supplierRepository.findById(id)
        return supplier !== null
      },
      txExists: async (ctx: TransactionContext, id: number) => {
        const supplier = await supplierRepository.txFindById(ctx, id)
        return supplier !== null
      },
    }

    const createInputFn = (
      ownerId: number,
      uploadResult: UploadResult
    ): CreateSupplierAttachmentInput => ({
      supplierId: ownerId,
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
      UploadSupplierAttachmentUseCase.CONFIG,
      createInputFn
    )
  }

  async execute(input: UploadSupplierAttachmentInput): Promise<SupplierAttachment> {
    return this.genericUseCase.execute({
      ownerId: input.supplierId,
      file: input.file,
      description: input.description,
    })
  }
}
