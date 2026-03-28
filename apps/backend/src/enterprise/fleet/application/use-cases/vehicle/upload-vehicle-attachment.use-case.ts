import {
  type OwnerExistsChecker,
  UploadAttachmentUseCase,
} from '@/shared/application/use-cases/upload-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort, UploadResult } from '@/shared/domain/ports/file-storage.port'
import type { TransactionContext, UnitOfWork } from '@/shared/domain/unit-of-work'
import type { VehicleRepository } from '../../../domain/vehicle/vehicle.repository'
import type {
  CreateVehicleAttachmentInput,
  ListVehicleAttachmentsOptions,
  VehicleAttachment,
} from '../../../domain/vehicle/vehicle-attachment.entity'
import type { VehicleAttachmentRepository } from '../../../domain/vehicle/vehicle-attachment.repository'

export interface UploadVehicleAttachmentInput {
  vehicleId: number
  file: Blob
  description?: string
}

export class UploadVehicleAttachmentUseCase {
  private readonly genericUseCase: UploadAttachmentUseCase<
    VehicleAttachment,
    CreateVehicleAttachmentInput,
    ListVehicleAttachmentsOptions
  >

  private static readonly CONFIG: AttachmentConfig = {
    ownerIdField: 'vehicleId',
    storageSubdirectory: 'vehicles',
    entityName: 'Vehicle',
  }

  constructor(
    vehicleRepository: VehicleRepository,
    attachmentRepository: VehicleAttachmentRepository,
    fileStorage: FileStoragePort,
    uow: UnitOfWork,
    eventBus: EventBus
  ) {
    const ownerChecker: OwnerExistsChecker = {
      exists: async (id: number) => {
        const vehicle = await vehicleRepository.findById(String(id))
        return vehicle !== null
      },
      txExists: async (ctx: TransactionContext, id: number) => {
        const vehicle = await vehicleRepository.txFindById(ctx, String(id))
        return vehicle !== null
      },
    }

    const createInputFn = (
      ownerId: number,
      uploadResult: UploadResult
    ): CreateVehicleAttachmentInput => ({
      vehicleId: ownerId,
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
      UploadVehicleAttachmentUseCase.CONFIG,
      createInputFn
    )
  }

  async execute(input: UploadVehicleAttachmentInput): Promise<VehicleAttachment> {
    return this.genericUseCase.execute({
      ownerId: input.vehicleId,
      file: input.file,
      description: input.description,
    })
  }
}
