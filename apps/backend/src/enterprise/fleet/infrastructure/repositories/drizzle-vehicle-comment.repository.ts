import { count, desc, eq } from 'drizzle-orm'
import type { Database } from '@/shared/infra/database/connection'
import { comments } from '@/shared/infra/database/schema/system'
import type {
  CreateVehicleCommentInput,
  ListVehicleCommentsOptions,
  ListVehicleCommentsResult,
  VehicleCommentRepository,
} from '../../domain/vehicle/vehicle-comment.repository'

export class DrizzleVehicleCommentRepository implements VehicleCommentRepository {
  constructor(private readonly db: Database) {}

  async create(input: CreateVehicleCommentInput) {
    const result = await this.db
      .insert(comments)
      .values({
        text: input.text,
        vehicleId: input.vehicleId,
        userId: input.userId,
      })
      .returning({
        id: comments.id,
        text: comments.text,
        vehicleId: comments.vehicleId,
        userId: comments.userId,
        createdAt: comments.createdAt,
        updatedAt: comments.updatedAt,
      })

    const comment = result[0]!
    return {
      id: comment.id,
      text: comment.text,
      vehicleId: comment.vehicleId ?? input.vehicleId,
      userId: comment.userId,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    }
  }

  async findByVehicleId(options: ListVehicleCommentsOptions): Promise<ListVehicleCommentsResult> {
    const { vehicleId, limit = 50, offset = 0 } = options

    const [rows, totalResult] = await Promise.all([
      this.db
        .select({
          id: comments.id,
          text: comments.text,
          vehicleId: comments.vehicleId,
          userId: comments.userId,
          createdAt: comments.createdAt,
          updatedAt: comments.updatedAt,
        })
        .from(comments)
        .where(eq(comments.vehicleId, vehicleId))
        .orderBy(desc(comments.createdAt))
        .limit(limit)
        .offset(offset),
      this.db.select({ count: count() }).from(comments).where(eq(comments.vehicleId, vehicleId)),
    ])

    return {
      comments: rows.map((row) => ({
        id: row.id,
        text: row.text,
        vehicleId: row.vehicleId ?? vehicleId,
        userId: row.userId,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      })),
      total: totalResult[0]?.count ?? 0,
    }
  }
}
