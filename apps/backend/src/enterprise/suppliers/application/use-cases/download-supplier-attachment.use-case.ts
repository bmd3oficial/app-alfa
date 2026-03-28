import {
  type DownloadAttachmentResult,
  DownloadAttachmentUseCase,
} from '@/shared/application/use-cases/download-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type {
  CreateSupplierAttachmentInput,
  ListSupplierAttachmentsOptions,
  SupplierAttachment,
} from '../../domain/supplier-attachment.entity'
import type { SupplierAttachmentRepository } from '../../domain/supplier-attachment.repository'

export interface DownloadSupplierAttachmentInput {
  supplierId: number
  attachmentId: number
}

const SUPPLIER_ATTACHMENT_CONFIG: AttachmentConfig = {
  ownerIdField: 'supplierId',
  storageSubdirectory: 'suppliers',
  entityName: 'Supplier',
}

function getSupplierOwnerId(attachment: SupplierAttachment): number {
  return attachment.supplierId
}

/**
 * Use case for downloading a supplier attachment.
 * Uses the generic DownloadAttachmentUseCase with supplier-specific configuration.
 */
export class DownloadSupplierAttachmentUseCase {
  private readonly genericUseCase: DownloadAttachmentUseCase<
    SupplierAttachment,
    CreateSupplierAttachmentInput,
    ListSupplierAttachmentsOptions
  >

  constructor(attachmentRepository: SupplierAttachmentRepository, fileStorage: FileStoragePort) {
    this.genericUseCase = new DownloadAttachmentUseCase(
      attachmentRepository,
      fileStorage,
      SUPPLIER_ATTACHMENT_CONFIG,
      getSupplierOwnerId
    )
  }

  async execute(input: DownloadSupplierAttachmentInput): Promise<DownloadAttachmentResult> {
    return this.genericUseCase.execute({
      ownerId: input.supplierId,
      attachmentId: input.attachmentId,
    })
  }
}
