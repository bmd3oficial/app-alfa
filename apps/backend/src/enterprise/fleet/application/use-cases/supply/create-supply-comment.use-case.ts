import { ValidationError } from '@/shared/errors/domain-error'
import { SupplyNotFoundError } from '../../../domain/supply/errors/supply-not-found.error'
import type { SupplyRepository } from '../../../domain/supply/supply.repository'
import type { SupplyComment } from '../../../domain/supply/supply-comment.entity'
import type { SupplyCommentRepository } from '../../../domain/supply/supply-comment.repository'

export interface CreateSupplyCommentInput {
  text: string
  supplyId: number
  userId: string
}

export class CreateSupplyCommentUseCase {
  constructor(
    private readonly supplyRepository: SupplyRepository,
    private readonly commentRepository: SupplyCommentRepository
  ) {}

  async execute(input: CreateSupplyCommentInput): Promise<SupplyComment> {
    if (!input.text.trim()) {
      throw new ValidationError('Comment text is required', 'text')
    }

    const supply = await this.supplyRepository.findById(input.supplyId)
    if (!supply) {
      throw new SupplyNotFoundError(input.supplyId)
    }

    return this.commentRepository.create({
      text: input.text.trim(),
      supplyId: input.supplyId,
      userId: input.userId,
    })
  }
}
