import { ValidationError } from '@/shared/errors/domain-error'
import type { DriverRepository } from '../../../domain/driver/driver.repository'
import type { DriverComment } from '../../../domain/driver/driver-comment.entity'
import type { DriverCommentRepository } from '../../../domain/driver/driver-comment.repository'
import { DriverNotFoundError } from '../../../domain/driver/errors/driver-not-found.error'

export interface CreateDriverCommentInput {
  text: string
  driverId: number
  userId: string
}

export class CreateDriverCommentUseCase {
  constructor(
    private readonly driverRepository: DriverRepository,
    private readonly commentRepository: DriverCommentRepository
  ) {}

  async execute(input: CreateDriverCommentInput): Promise<DriverComment> {
    if (!input.text.trim()) {
      throw new ValidationError('Comment text is required', 'text')
    }

    const driver = await this.driverRepository.findById(String(input.driverId))
    if (!driver) {
      throw new DriverNotFoundError(String(input.driverId))
    }

    return this.commentRepository.create({
      text: input.text.trim(),
      driverId: input.driverId,
      userId: input.userId,
    })
  }
}
