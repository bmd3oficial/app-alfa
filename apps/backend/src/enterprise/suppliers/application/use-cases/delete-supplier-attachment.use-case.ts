import {
  type DeleteAttachmentResult,
  DeleteAttachmentUseCase,
} from '@/shared/application/use-cases/delete-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type {
  CreateSupplierAttachmentInput,
  ListSupplierAttachmentsOptions,
  SupplierAttachment,
} from '../../domain/supplier-attachment.entity'
import type { SupplierAttachmentRepository } from '../../domain/supplier-attachment.repository'

export interface DeleteSupplierAttachmentInput {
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
 * Use case for deleting a supplier attachment.
 * Uses the generic DeleteAttachmentUseCase with supplier-specific configuration.
 */
export class DeleteSupplierAttachmentUseCase {
  private readonly genericUseCase: DeleteAttachmentUseCase<
    SupplierAttachment,
    CreateSupplierAttachmentInput,
    ListSupplierAttachmentsOptions
  >

  constructor(
    attachmentRepository: SupplierAttachmentRepository,
    fileStorage: FileStoragePort,
    uow: UnitOfWork,
    eventBus: EventBus
  ) {
    this.genericUseCase = new DeleteAttachmentUseCase(
      attachmentRepository,
      fileStorage,
      uow,
      eventBus,
      SUPPLIER_ATTACHMENT_CONFIG,
      getSupplierOwnerId
    )
  }

  async execute(input: DeleteSupplierAttachmentInput): Promise<DeleteAttachmentResult> {
    return this.genericUseCase.execute({
      ownerId: input.supplierId,
      attachmentId: input.attachmentId,
    })
  }
}
