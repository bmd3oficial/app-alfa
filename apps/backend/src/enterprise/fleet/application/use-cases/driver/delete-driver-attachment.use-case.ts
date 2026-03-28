import {
  type DeleteAttachmentResult,
  DeleteAttachmentUseCase,
} from '@/shared/application/use-cases/delete-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type {
  CreateDriverAttachmentInput,
  DriverAttachment,
  ListDriverAttachmentsOptions,
} from '../../../domain/driver/driver-attachment.entity'
import type { DriverAttachmentRepository } from '../../../domain/driver/driver-attachment.repository'

/**
 * Input for delete driver attachment use case.
 */
export interface DeleteDriverAttachmentInput {
  driverId: number
  attachmentId: number
}

/**
 * Driver-specific delete attachment use case.
 * Wraps the generic DeleteAttachmentUseCase with driver-specific configuration.
 */
export class DeleteDriverAttachmentUseCase {
  private readonly genericUseCase: DeleteAttachmentUseCase<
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
    repository: DriverAttachmentRepository,
    fileStorage: FileStoragePort,
    uow: UnitOfWork,
    eventBus: EventBus
  ) {
    const getOwnerIdFn = (attachment: DriverAttachment): number => attachment.driverId

    this.genericUseCase = new DeleteAttachmentUseCase(
      repository,
      fileStorage,
      uow,
      eventBus,
      DeleteDriverAttachmentUseCase.CONFIG,
      getOwnerIdFn
    )
  }

  async execute(input: DeleteDriverAttachmentInput): Promise<DeleteAttachmentResult> {
    return this.genericUseCase.execute({
      ownerId: input.driverId,
      attachmentId: input.attachmentId,
    })
  }
}
