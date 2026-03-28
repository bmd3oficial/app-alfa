import { ValidationError } from '@/shared/errors/domain-error'
import { VehicleNotFoundError } from '../../../domain/vehicle/errors/vehicle-not-found.error'
import type { VehicleRepository } from '../../../domain/vehicle/vehicle.repository'
import type { VehicleComment } from '../../../domain/vehicle/vehicle-comment.entity'
import type { VehicleCommentRepository } from '../../../domain/vehicle/vehicle-comment.repository'

export interface CreateVehicleCommentInput {
  text: string
  vehicleId: number
  userId: string
}

export class CreateVehicleCommentUseCase {
  constructor(
    private readonly vehicleRepository: VehicleRepository,
    private readonly commentRepository: VehicleCommentRepository
  ) {}

  async execute(input: CreateVehicleCommentInput): Promise<VehicleComment> {
    if (!input.text.trim()) {
      throw new ValidationError('Comment text is required', 'text')
    }

    const vehicle = await this.vehicleRepository.findById(String(input.vehicleId))
    if (!vehicle) {
      throw new VehicleNotFoundError(String(input.vehicleId))
    }

    return this.commentRepository.create({
      text: input.text.trim(),
      vehicleId: input.vehicleId,
      userId: input.userId,
    })
  }
}
