import type {
  ListSupplyCommentsResult,
  SupplyCommentRepository,
} from '../../../domain/supply/supply-comment.repository'

export interface ListSupplyCommentsInput {
  supplyId: number
  limit?: number
  offset?: number
}

export class ListSupplyCommentsUseCase {
  constructor(private readonly repository: SupplyCommentRepository) {}

  async execute(input: ListSupplyCommentsInput): Promise<ListSupplyCommentsResult> {
    return this.repository.findBySupplyId({
      supplyId: input.supplyId,
      limit: input.limit,
      offset: input.offset,
    })
  }
}
