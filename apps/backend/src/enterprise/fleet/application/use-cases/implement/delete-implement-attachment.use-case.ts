import {
  type DeleteAttachmentResult,
  DeleteAttachmentUseCase,
} from '@/shared/application/use-cases/delete-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type {
  CreateImplementAttachmentInput,
  ImplementAttachment,
  ListImplementAttachmentsOptions,
} from '../../../domain/implement/implement-attachment.entity'
import type { ImplementAttachmentRepository } from '../../../domain/implement/implement-attachment.repository'

/**
 * Input for delete implement attachment use case.
 */
export interface DeleteImplementAttachmentInput {
  implementId: number
  attachmentId: number
}

/**
 * Implement-specific delete attachment use case.
 * Wraps the generic DeleteAttachmentUseCase with implement-specific configuration.
 */
export class DeleteImplementAttachmentUseCase {
  private readonly genericUseCase: DeleteAttachmentUseCase<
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
    repository: ImplementAttachmentRepository,
    fileStorage: FileStoragePort,
    uow: UnitOfWork,
    eventBus: EventBus
  ) {
    const getOwnerIdFn = (attachment: ImplementAttachment): number => attachment.implementId

    this.genericUseCase = new DeleteAttachmentUseCase(
      repository,
      fileStorage,
      uow,
      eventBus,
      DeleteImplementAttachmentUseCase.CONFIG,
      getOwnerIdFn
    )
  }

  async execute(input: DeleteImplementAttachmentInput): Promise<DeleteAttachmentResult> {
    return this.genericUseCase.execute({
      ownerId: input.implementId,
      attachmentId: input.attachmentId,
    })
  }
}
