import {
  type DownloadAttachmentResult,
  DownloadAttachmentUseCase,
} from '@/shared/application/use-cases/download-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type {
  CreateImplementAttachmentInput,
  ImplementAttachment,
  ListImplementAttachmentsOptions,
} from '../../../domain/implement/implement-attachment.entity'
import type { ImplementAttachmentRepository } from '../../../domain/implement/implement-attachment.repository'

/**
 * Input for download implement attachment use case.
 */
export interface DownloadImplementAttachmentInput {
  implementId: number
  attachmentId: number
}

/**
 * Result type for download implement attachment.
 */
export type DownloadImplementAttachmentResult = DownloadAttachmentResult

/**
 * Implement-specific download attachment use case.
 * Wraps the generic DownloadAttachmentUseCase with implement-specific configuration.
 */
export class DownloadImplementAttachmentUseCase {
  private readonly genericUseCase: DownloadAttachmentUseCase<
    ImplementAttachment,
    CreateImplementAttachmentInput,
    ListImplementAttachmentsOptions
  >

  private static readonly CONFIG: AttachmentConfig = {
    ownerIdField: 'implementId',
    storageSubdirectory: 'implements',
    entityName: 'Implement',
  }

  constructor(repository: ImplementAttachmentRepository, fileStorage: FileStoragePort) {
    const getOwnerIdFn = (attachment: ImplementAttachment): number => attachment.implementId

    this.genericUseCase = new DownloadAttachmentUseCase(
      repository,
      fileStorage,
      DownloadImplementAttachmentUseCase.CONFIG,
      getOwnerIdFn
    )
  }

  async execute(
    input: DownloadImplementAttachmentInput
  ): Promise<DownloadImplementAttachmentResult> {
    return this.genericUseCase.execute({
      ownerId: input.implementId,
      attachmentId: input.attachmentId,
    })
  }
}
