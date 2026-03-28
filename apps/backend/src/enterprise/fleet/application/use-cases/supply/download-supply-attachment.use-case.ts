import {
  type DownloadAttachmentResult,
  DownloadAttachmentUseCase,
} from '@/shared/application/use-cases/download-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type {
  CreateSupplyAttachmentInput,
  ListSupplyAttachmentsOptions,
  SupplyAttachment,
} from '../../../domain/supply/supply-attachment.entity'
import type { SupplyAttachmentRepository } from '../../../domain/supply/supply-attachment.repository'

/**
 * Input for download supply attachment use case.
 */
export interface DownloadSupplyAttachmentInput {
  supplyId: number
  attachmentId: number
}

/**
 * Result type for download supply attachment.
 */
export type DownloadSupplyAttachmentResult = DownloadAttachmentResult

/**
 * Supply-specific download attachment use case.
 * Wraps the generic DownloadAttachmentUseCase with supply-specific configuration.
 */
export class DownloadSupplyAttachmentUseCase {
  private readonly genericUseCase: DownloadAttachmentUseCase<
    SupplyAttachment,
    CreateSupplyAttachmentInput,
    ListSupplyAttachmentsOptions
  >

  private static readonly CONFIG: AttachmentConfig = {
    ownerIdField: 'supplyId',
    storageSubdirectory: 'supplies',
    entityName: 'Supply',
  }

  constructor(repository: SupplyAttachmentRepository, fileStorage: FileStoragePort) {
    const getOwnerIdFn = (attachment: SupplyAttachment): number => attachment.supplyId

    this.genericUseCase = new DownloadAttachmentUseCase(
      repository,
      fileStorage,
      DownloadSupplyAttachmentUseCase.CONFIG,
      getOwnerIdFn
    )
  }

  async execute(input: DownloadSupplyAttachmentInput): Promise<DownloadSupplyAttachmentResult> {
    return this.genericUseCase.execute({
      ownerId: input.supplyId,
      attachmentId: input.attachmentId,
    })
  }
}
