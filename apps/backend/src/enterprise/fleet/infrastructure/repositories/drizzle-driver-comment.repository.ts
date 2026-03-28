import { count, desc, eq } from 'drizzle-orm'
import type { Database } from '@/shared/infra/database/connection'
import { comments } from '@/shared/infra/database/schema/system'
import type {
  CreateDriverCommentInput,
  DriverCommentRepository,
  ListDriverCommentsOptions,
  ListDriverCommentsResult,
} from '../../domain/driver/driver-comment.repository'

export class DrizzleDriverCommentRepository implements DriverCommentRepository {
  constructor(private readonly db: Database) {}

  async create(input: CreateDriverCommentInput) {
    const result = await this.db
      .insert(comments)
      .values({
        text: input.text,
        driverId: input.driverId,
        userId: input.userId,
      })
      .returning({
        id: comments.id,
        text: comments.text,
        driverId: comments.driverId,
        userId: comments.userId,
        createdAt: comments.createdAt,
        updatedAt: comments.updatedAt,
      })

    const comment = result[0]!
    return {
      id: comment.id,
      text: comment.text,
      driverId: comment.driverId ?? input.driverId,
      userId: comment.userId,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    }
  }

  async findByDriverId(options: ListDriverCommentsOptions): Promise<ListDriverCommentsResult> {
    const { driverId, limit = 50, offset = 0 } = options

    const [rows, totalResult] = await Promise.all([
      this.db
        .select({
          id: comments.id,
          text: comments.text,
          driverId: comments.driverId,
          userId: comments.userId,
          createdAt: comments.createdAt,
          updatedAt: comments.updatedAt,
        })
        .from(comments)
        .where(eq(comments.driverId, driverId))
        .orderBy(desc(comments.createdAt))
        .limit(limit)
        .offset(offset),
      this.db.select({ count: count() }).from(comments).where(eq(comments.driverId, driverId)),
    ])

    return {
      comments: rows.map((row) => ({
        id: row.id,
        text: row.text,
        driverId: row.driverId ?? driverId,
        userId: row.userId,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      })),
      total: totalResult[0]?.count ?? 0,
    }
  }
}
