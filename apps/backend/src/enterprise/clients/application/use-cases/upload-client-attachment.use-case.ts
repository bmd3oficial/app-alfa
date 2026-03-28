import {
  type OwnerExistsChecker,
  UploadAttachmentUseCase,
} from '@/shared/application/use-cases/upload-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort, UploadResult } from '@/shared/domain/ports/file-storage.port'
import type { TransactionContext, UnitOfWork } from '@/shared/domain/unit-of-work'
import type { ClientRepository } from '../../domain/client.repository'
import type {
  ClientAttachment,
  CreateClientAttachmentInput,
  ListClientAttachmentsOptions,
} from '../../domain/client-attachment.entity'
import type { ClientAttachmentRepository } from '../../domain/client-attachment.repository'

export interface UploadClientAttachmentInput {
  clientId: number
  file: Blob
  description?: string
}

/**
 * Client-specific upload attachment use case.
 * Wraps the generic UploadAttachmentUseCase with client-specific configuration.
 */
export class UploadClientAttachmentUseCase {
  private readonly genericUseCase: UploadAttachmentUseCase<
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
    clientRepository: ClientRepository,
    attachmentRepository: ClientAttachmentRepository,
    fileStorage: FileStoragePort,
    uow: UnitOfWork,
    eventBus: EventBus
  ) {
    const ownerChecker: OwnerExistsChecker = {
      exists: async (id: number) => {
        const client = await clientRepository.findById(id)
        return client !== null
      },
      txExists: async (ctx: TransactionContext, id: number) => {
        const client = await clientRepository.txFindById(ctx, id)
        return client !== null
      },
    }

    const createInputFn = (
      ownerId: number,
      uploadResult: UploadResult
    ): CreateClientAttachmentInput => ({
      clientId: ownerId,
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
      UploadClientAttachmentUseCase.CONFIG,
      createInputFn
    )
  }

  async execute(input: UploadClientAttachmentInput): Promise<ClientAttachment> {
    return this.genericUseCase.execute({
      ownerId: input.clientId,
      file: input.file,
      description: input.description,
    })
  }
}
