import type {
  DriverCommentRepository,
  ListDriverCommentsResult,
} from '../../../domain/driver/driver-comment.repository'

export interface ListDriverCommentsInput {
  driverId: number
  limit?: number
  offset?: number
}

export class ListDriverCommentsUseCase {
  constructor(private readonly repository: DriverCommentRepository) {}

  async execute(input: ListDriverCommentsInput): Promise<ListDriverCommentsResult> {
    return this.repository.findByDriverId({
      driverId: input.driverId,
      limit: input.limit,
      offset: input.offset,
    })
  }
}
