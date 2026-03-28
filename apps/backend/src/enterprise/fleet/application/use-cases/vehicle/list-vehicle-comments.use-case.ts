import type {
  ListVehicleCommentsResult,
  VehicleCommentRepository,
} from '../../../domain/vehicle/vehicle-comment.repository'

export interface ListVehicleCommentsInput {
  vehicleId: number
  limit?: number
  offset?: number
}

export class ListVehicleCommentsUseCase {
  constructor(private readonly repository: VehicleCommentRepository) {}

  async execute(input: ListVehicleCommentsInput): Promise<ListVehicleCommentsResult> {
    return this.repository.findByVehicleId({
      vehicleId: input.vehicleId,
      limit: input.limit,
      offset: input.offset,
    })
  }
}
