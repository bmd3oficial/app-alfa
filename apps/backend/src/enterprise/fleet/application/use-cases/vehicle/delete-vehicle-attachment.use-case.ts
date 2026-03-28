import {
  type DeleteAttachmentResult,
  DeleteAttachmentUseCase,
} from '@/shared/application/use-cases/delete-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type {
  CreateVehicleAttachmentInput,
  ListVehicleAttachmentsOptions,
  VehicleAttachment,
} from '../../../domain/vehicle/vehicle-attachment.entity'
import type { VehicleAttachmentRepository } from '../../../domain/vehicle/vehicle-attachment.repository'

/**
 * Input for delete vehicle attachment use case.
 */
export interface DeleteVehicleAttachmentInput {
  vehicleId: number
  attachmentId: number
}

/**
 * Vehicle-specific delete attachment use case.
 * Wraps the generic DeleteAttachmentUseCase with vehicle-specific configuration.
 */
export class DeleteVehicleAttachmentUseCase {
  private readonly genericUseCase: DeleteAttachmentUseCase<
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
    repository: VehicleAttachmentRepository,
    fileStorage: FileStoragePort,
    uow: UnitOfWork,
    eventBus: EventBus
  ) {
    const getOwnerIdFn = (attachment: VehicleAttachment): number => attachment.vehicleId

    this.genericUseCase = new DeleteAttachmentUseCase(
      repository,
      fileStorage,
      uow,
      eventBus,
      DeleteVehicleAttachmentUseCase.CONFIG,
      getOwnerIdFn
    )
  }

  async execute(input: DeleteVehicleAttachmentInput): Promise<DeleteAttachmentResult> {
    return this.genericUseCase.execute({
      ownerId: input.vehicleId,
      attachmentId: input.attachmentId,
    })
  }
}
