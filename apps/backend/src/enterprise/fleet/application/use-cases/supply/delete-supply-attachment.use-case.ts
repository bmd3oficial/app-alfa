import {
  type DeleteAttachmentResult,
  DeleteAttachmentUseCase,
} from '@/shared/application/use-cases/delete-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type {
  CreateSupplyAttachmentInput,
  ListSupplyAttachmentsOptions,
  SupplyAttachment,
} from '../../../domain/supply/supply-attachment.entity'
import type { SupplyAttachmentRepository } from '../../../domain/supply/supply-attachment.repository'

/**
 * Input for delete supply attachment use case.
 */
export interface DeleteSupplyAttachmentInput {
  supplyId: number
  attachmentId: number
}

/**
 * Supply-specific delete attachment use case.
 * Wraps the generic DeleteAttachmentUseCase with supply-specific configuration.
 */
export class DeleteSupplyAttachmentUseCase {
  private readonly genericUseCase: DeleteAttachmentUseCase<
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
    repository: SupplyAttachmentRepository,
    fileStorage: FileStoragePort,
    uow: UnitOfWork,
    eventBus: EventBus
  ) {
    const getOwnerIdFn = (attachment: SupplyAttachment): number => attachment.supplyId

    this.genericUseCase = new DeleteAttachmentUseCase(
      repository,
      fileStorage,
      uow,
      eventBus,
      DeleteSupplyAttachmentUseCase.CONFIG,
      getOwnerIdFn
    )
  }

  async execute(input: DeleteSupplyAttachmentInput): Promise<DeleteAttachmentResult> {
    return this.genericUseCase.execute({
      ownerId: input.supplyId,
      attachmentId: input.attachmentId,
    })
  }
}
