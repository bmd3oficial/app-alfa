import {
  type DeleteAttachmentResult,
  DeleteAttachmentUseCase,
} from '@/shared/application/use-cases/delete-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type {
  ClientAttachment,
  CreateClientAttachmentInput,
  ListClientAttachmentsOptions,
} from '../../domain/client-attachment.entity'
import type { ClientAttachmentRepository } from '../../domain/client-attachment.repository'

export interface DeleteClientAttachmentInput {
  clientId: number
  attachmentId: number
}

/**
 * Client-specific delete attachment use case.
 * Wraps the generic DeleteAttachmentUseCase with client-specific configuration.
 */
export class DeleteClientAttachmentUseCase {
  private readonly genericUseCase: DeleteAttachmentUseCase<
    ClientAttachment,
    CreateClientAttachmentInput,
    ListClientAttachmentsOptions
  >

  private static readonly CONFIG: AttachmentConfig = {
    ownerIdField: 'clientId',
    storageSubdirectory: 'clients',
    entityName: 'Client',
  }

  constructor(
    repository: ClientAttachmentRepository,
    fileStorage: FileStoragePort,
    uow: UnitOfWork,
    eventBus: EventBus
  ) {
    const getOwnerIdFn = (attachment: ClientAttachment): number => attachment.clientId

    this.genericUseCase = new DeleteAttachmentUseCase(
      repository,
      fileStorage,
      uow,
      eventBus,
      DeleteClientAttachmentUseCase.CONFIG,
      getOwnerIdFn
    )
  }

  async execute(input: DeleteClientAttachmentInput): Promise<DeleteAttachmentResult> {
    return this.genericUseCase.execute({
      ownerId: input.clientId,
      attachmentId: input.attachmentId,
    })
  }
}
