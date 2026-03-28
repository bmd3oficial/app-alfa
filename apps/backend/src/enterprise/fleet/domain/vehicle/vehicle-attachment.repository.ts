import type { AttachmentRepository } from '@/shared/domain/attachments'
import type {
  CreateVehicleAttachmentInput,
  ListVehicleAttachmentsOptions,
  VehicleAttachment,
} from './vehicle-attachment.entity'

export type VehicleAttachmentRepository = AttachmentRepository<
  VehicleAttachment,
  CreateVehicleAttachmentInput,
  ListVehicleAttachmentsOptions
>
