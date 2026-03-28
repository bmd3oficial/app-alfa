import {
  type DownloadAttachmentResult,
  DownloadAttachmentUseCase,
} from '@/shared/application/use-cases/download-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type {
  ClientAttachment,
  CreateClientAttachmentInput,
  ListClientAttachmentsOptions,
} from '../../domain/client-attachment.entity'
import type { ClientAttachmentRepository } from '../../domain/client-attachment.repository'

export interface DownloadClientAttachmentInput {
  clientId: number
  attachmentId: number
}

export type DownloadClientAttachmentResult = DownloadAttachmentResult

/**
 * Client-specific download attachment use case.
 * Wraps the generic DownloadAttachmentUseCase with client-specific configuration.
 */
export class DownloadClientAttachmentUseCase {
  private readonly genericUseCase: DownloadAttachmentUseCase<
    ClientAttachment,
    CreateClientAttachmentInput,
    ListClientAttachmentsOptions
  >

  private static readonly CONFIG: AttachmentConfig = {
    ownerIdField: 'clientId',
    storageSubdirectory: 'clients',
    entityName: 'Client',
  }

  constructor(repository: ClientAttachmentRepository, fileStorage: FileStoragePort) {
    const getOwnerIdFn = (attachment: ClientAttachment): number => attachment.clientId

    this.genericUseCase = new DownloadAttachmentUseCase(
      repository,
      fileStorage,
      DownloadClientAttachmentUseCase.CONFIG,
      getOwnerIdFn
    )
  }

  async execute(input: DownloadClientAttachmentInput): Promise<DownloadClientAttachmentResult> {
    return this.genericUseCase.execute({
      ownerId: input.clientId,
      attachmentId: input.attachmentId,
    })
  }
}
