import type {
  Attachment,
  CreateAttachmentInput,
  ListAttachmentsOptions,
  ListAttachmentsResult,
} from '@/shared/domain/attachments'

export interface VehicleAttachment extends Attachment {
  vehicleId: number
}

export interface CreateVehicleAttachmentInput extends CreateAttachmentInput {
  vehicleId: number
}

export interface ListVehicleAttachmentsOptions extends ListAttachmentsOptions {
  vehicleId: number
}

export type ListVehicleAttachmentsResult = ListAttachmentsResult<VehicleAttachment>
