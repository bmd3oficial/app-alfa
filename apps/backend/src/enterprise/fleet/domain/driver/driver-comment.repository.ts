import type { DriverComment } from './driver-comment.entity'

export interface CreateDriverCommentInput {
  text: string
  driverId: number
  userId: string
}

export interface ListDriverCommentsOptions {
  driverId: number
  limit?: number
  offset?: number
}

export interface ListDriverCommentsResult {
  comments: DriverComment[]
  total: number
}

export interface DriverCommentRepository {
  create(input: CreateDriverCommentInput): Promise<DriverComment>
  findByDriverId(options: ListDriverCommentsOptions): Promise<ListDriverCommentsResult>
}
