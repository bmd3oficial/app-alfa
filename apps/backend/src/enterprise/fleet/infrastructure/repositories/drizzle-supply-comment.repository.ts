import { count, desc, eq } from 'drizzle-orm'
import type { Database } from '@/shared/infra/database/connection'
import { comments } from '@/shared/infra/database/schema/system'
import type {
  CreateSupplyCommentInput,
  ListSupplyCommentsOptions,
  ListSupplyCommentsResult,
  SupplyCommentRepository,
} from '../../domain/supply/supply-comment.repository'

export class DrizzleSupplyCommentRepository implements SupplyCommentRepository {
  constructor(private readonly db: Database) {}

  async create(input: CreateSupplyCommentInput) {
    const result = await this.db
      .insert(comments)
      .values({
        text: input.text,
        supplyId: input.supplyId,
        userId: input.userId,
      })
      .returning({
        id: comments.id,
        text: comments.text,
        supplyId: comments.supplyId,
        userId: comments.userId,
        createdAt: comments.createdAt,
        updatedAt: comments.updatedAt,
      })

    const comment = result[0]!
    return {
      id: comment.id,
      text: comment.text,
      supplyId: comment.supplyId ?? input.supplyId,
      userId: comment.userId,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    }
  }

  async findBySupplyId(options: ListSupplyCommentsOptions): Promise<ListSupplyCommentsResult> {
    const { supplyId, limit = 50, offset = 0 } = options

    const [rows, totalResult] = await Promise.all([
      this.db
        .select({
          id: comments.id,
          text: comments.text,
          supplyId: comments.supplyId,
          userId: comments.userId,
          createdAt: comments.createdAt,
          updatedAt: comments.updatedAt,
        })
        .from(comments)
        .where(eq(comments.supplyId, supplyId))
        .orderBy(desc(comments.createdAt))
        .limit(limit)
        .offset(offset),
      this.db.select({ count: count() }).from(comments).where(eq(comments.supplyId, supplyId)),
    ])

    return {
      comments: rows.map((row) => ({
        id: row.id,
        text: row.text,
        supplyId: row.supplyId ?? supplyId,
        userId: row.userId,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      })),
      total: totalResult[0]?.count ?? 0,
    }
  }
}
