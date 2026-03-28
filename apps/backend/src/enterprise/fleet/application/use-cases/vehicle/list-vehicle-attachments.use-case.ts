import {
  type ListAttachmentsInput,
  ListAttachmentsUseCase,
} from '@/shared/application/use-cases/list-attachments.use-case'
import type { ListAttachmentsResult } from '@/shared/domain/attachments'
import type {
  CreateVehicleAttachmentInput,
  ListVehicleAttachmentsOptions,
  VehicleAttachment,
} from '../../../domain/vehicle/vehicle-attachment.entity'
import type { VehicleAttachmentRepository } from '../../../domain/vehicle/vehicle-attachment.repository'

export interface ListVehicleAttachmentsInput {
  vehicleId: number
  limit?: number
  offset?: number
}

export type ListVehicleAttachmentsResult = ListAttachmentsResult<VehicleAttachment>

export class ListVehicleAttachmentsUseCase {
  private readonly genericUseCase: ListAttachmentsUseCase<
    VehicleAttachment,
    CreateVehicleAttachmentInput,
    ListVehicleAttachmentsOptions
  >

  constructor(repository: VehicleAttachmentRepository) {
    const createOptionsFn = (input: ListAttachmentsInput): ListVehicleAttachmentsOptions => ({
      vehicleId: input.ownerId,
      limit: input.limit ?? 50,
      offset: input.offset ?? 0,
    })

    this.genericUseCase = new ListAttachmentsUseCase(repository, createOptionsFn)
  }

  async execute(input: ListVehicleAttachmentsInput): Promise<ListVehicleAttachmentsResult> {
    return this.genericUseCase.execute({
      ownerId: input.vehicleId,
      limit: input.limit,
      offset: input.offset,
    })
  }
}
