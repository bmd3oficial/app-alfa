import type { VehicleComment } from './vehicle-comment.entity'

export interface CreateVehicleCommentInput {
  text: string
  vehicleId: number
  userId: string
}

export interface ListVehicleCommentsOptions {
  vehicleId: number
  limit?: number
  offset?: number
}

export interface ListVehicleCommentsResult {
  comments: VehicleComment[]
  total: number
}

export interface VehicleCommentRepository {
  create(input: CreateVehicleCommentInput): Promise<VehicleComment>
  findByVehicleId(options: ListVehicleCommentsOptions): Promise<ListVehicleCommentsResult>
}
