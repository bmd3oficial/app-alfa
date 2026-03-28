import type { SupplyComment } from './supply-comment.entity'

export interface CreateSupplyCommentInput {
  text: string
  supplyId: number
  userId: string
}

export interface ListSupplyCommentsOptions {
  supplyId: number
  limit?: number
  offset?: number
}

export interface ListSupplyCommentsResult {
  comments: SupplyComment[]
  total: number
}

export interface SupplyCommentRepository {
  create(input: CreateSupplyCommentInput): Promise<SupplyComment>
  findBySupplyId(options: ListSupplyCommentsOptions): Promise<ListSupplyCommentsResult>
}
