import {
  type DownloadAttachmentResult,
  DownloadAttachmentUseCase,
} from '@/shared/application/use-cases/download-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type {
  CreateVehicleAttachmentInput,
  ListVehicleAttachmentsOptions,
  VehicleAttachment,
} from '../../../domain/vehicle/vehicle-attachment.entity'
import type { VehicleAttachmentRepository } from '../../../domain/vehicle/vehicle-attachment.repository'

/**
 * Input for download vehicle attachment use case.
 */
export interface DownloadVehicleAttachmentInput {
  vehicleId: number
  attachmentId: number
}

/**
 * Result type for download vehicle attachment.
 */
export type DownloadVehicleAttachmentResult = DownloadAttachmentResult

/**
 * Vehicle-specific download attachment use case.
 * Wraps the generic DownloadAttachmentUseCase with vehicle-specific configuration.
 */
export class DownloadVehicleAttachmentUseCase {
  private readonly genericUseCase: DownloadAttachmentUseCase<
    VehicleAttachment,
    CreateVehicleAttachmentInput,
    ListVehicleAttachmentsOptions
  >

  private static readonly CONFIG: AttachmentConfig = {
    ownerIdField: 'vehicleId',
    storageSubdirectory: 'vehicles',
    entityName: 'Vehicle',
  }

  constructor(repository: VehicleAttachmentRepository, fileStorage: FileStoragePort) {
    const getOwnerIdFn = (attachment: VehicleAttachment): number => attachment.vehicleId

    this.genericUseCase = new DownloadAttachmentUseCase(
      repository,
      fileStorage,
      DownloadVehicleAttachmentUseCase.CONFIG,
      getOwnerIdFn
    )
  }

  async execute(input: DownloadVehicleAttachmentInput): Promise<DownloadVehicleAttachmentResult> {
    return this.genericUseCase.execute({
      ownerId: input.vehicleId,
      attachmentId: input.attachmentId,
    })
  }
}
