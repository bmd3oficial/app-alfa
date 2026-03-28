import {
  type DownloadAttachmentResult,
  DownloadAttachmentUseCase,
} from '@/shared/application/use-cases/download-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type {
  CreateDriverAttachmentInput,
  DriverAttachment,
  ListDriverAttachmentsOptions,
} from '../../../domain/driver/driver-attachment.entity'
import type { DriverAttachmentRepository } from '../../../domain/driver/driver-attachment.repository'

/**
 * Input for download driver attachment use case.
 */
export interface DownloadDriverAttachmentInput {
  driverId: number
  attachmentId: number
}

/**
 * Result type for download driver attachment.
 */
export type DownloadDriverAttachmentResult = DownloadAttachmentResult

/**
 * Driver-specific download attachment use case.
 * Wraps the generic DownloadAttachmentUseCase with driver-specific configuration.
 */
export class DownloadDriverAttachmentUseCase {
  private readonly genericUseCase: DownloadAttachmentUseCase<
    DriverAttachment,
    CreateDriverAttachmentInput,
    ListDriverAttachmentsOptions
  >

  private static readonly CONFIG: AttachmentConfig = {
    ownerIdField: 'driverId',
    storageSubdirectory: 'drivers',
    entityName: 'Driver',
  }

  constructor(repository: DriverAttachmentRepository, fileStorage: FileStoragePort) {
    const getOwnerIdFn = (attachment: DriverAttachment): number => attachment.driverId

    this.genericUseCase = new DownloadAttachmentUseCase(
      repository,
      fileStorage,
      DownloadDriverAttachmentUseCase.CONFIG,
      getOwnerIdFn
    )
  }

  async execute(input: DownloadDriverAttachmentInput): Promise<DownloadDriverAttachmentResult> {
    return this.genericUseCase.execute({
      ownerId: input.driverId,
      attachmentId: input.attachmentId,
    })
  }
}
