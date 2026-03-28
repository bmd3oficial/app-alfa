import { and, count, desc, eq, gte, lt, lte } from 'drizzle-orm'
import type { Database } from '@/shared/infra/database/connection'
import { systemLogs } from '@/shared/infra/database/schema/system'
import type {
  CreateSystemLogInput,
  ListSystemLogsInput,
  ListSystemLogsResult,
  SystemLog,
} from '../../domain/system-log.entity'
import type { SystemLogRepository } from '../../domain/system-log.repository'

/**
 * Drizzle ORM implementation of SystemLogRepository
 */
export class DrizzleSystemLogRepository implements SystemLogRepository {
  constructor(private readonly db: Database) {}

  async findAll(input: ListSystemLogsInput): Promise<ListSystemLogsResult> {
    const conditions = this.buildConditions(input)

    const [logs, totalResult] = await Promise.all([
      this.db
        .select()
        .from(systemLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(systemLogs.createdAt))
        .limit(input.limit ?? 50)
        .offset(input.offset ?? 0),
      this.db
        .select({ count: count() })
        .from(systemLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined),
    ])

    return {
      logs: logs.map(this.mapToEntity),
      total: totalResult[0]?.count ?? 0,
    }
  }

  async count(input: Omit<ListSystemLogsInput, 'limit' | 'offset'>): Promise<number> {
    const conditions = this.buildConditions(input)

    const result = await this.db
      .select({ count: count() })
      .from(systemLogs)
      .where(conditions.length > 0 ? and(...conditions) : undefined)

    return result[0]?.count ?? 0
  }

  async findById(id: number): Promise<SystemLog | null> {
    const result = await this.db.select().from(systemLogs).where(eq(systemLogs.id, id)).limit(1)

    return result[0] ? this.mapToEntity(result[0]) : null
  }

  async getModules(): Promise<string[]> {
    const result = await this.db
      .selectDistinct({ module: systemLogs.module })
      .from(systemLogs)
      .orderBy(systemLogs.module)

    return result.map((r) => r.module)
  }

  async getActions(): Promise<string[]> {
    const result = await this.db
      .selectDistinct({ action: systemLogs.action })
      .from(systemLogs)
      .orderBy(systemLogs.action)

    return result.map((r) => r.action)
  }

  async create(input: CreateSystemLogInput): Promise<SystemLog> {
    const result = await this.db
      .insert(systemLogs)
      .values({
        userId: input.userId,
        action: input.action,
        module: input.module,
        description: input.description ?? null,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        oldValues: input.oldValues ?? null,
        newValues: input.newValues ?? null,
      })
      .returning()

    // result[0] is guaranteed to exist after a successful insert
    return this.mapToEntity(result[0]!)
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db
      .delete(systemLogs)
      .where(eq(systemLogs.id, id))
      .returning({ id: systemLogs.id })

    return result.length > 0
  }

  async deleteOlderThan(date: Date): Promise<number> {
    const result = await this.db
      .delete(systemLogs)
      .where(lt(systemLogs.createdAt, date))
      .returning({ id: systemLogs.id })

    return result.length
  }

  /**
   * Build query conditions from input filters
   */
  private buildConditions(input: Omit<ListSystemLogsInput, 'limit' | 'offset'>) {
    const conditions = []

    if (input.userId) {
      conditions.push(eq(systemLogs.userId, input.userId))
    }

    if (input.action) {
      conditions.push(eq(systemLogs.action, input.action))
    }

    if (input.module) {
      conditions.push(eq(systemLogs.module, input.module))
    }

    if (input.entityType) {
      conditions.push(eq(systemLogs.entityType, input.entityType))
    }

    if (input.entityId !== undefined) {
      conditions.push(eq(systemLogs.entityId, input.entityId))
    }

    if (input.from) {
      conditions.push(gte(systemLogs.createdAt, input.from))
    }

    if (input.to) {
      conditions.push(lte(systemLogs.createdAt, input.to))
    }

    return conditions
  }

  /**
   * Map database row to domain entity
   */
  private mapToEntity(row: typeof systemLogs.$inferSelect): SystemLog {
    return {
      id: row.id,
      userId: row.userId,
      action: row.action,
      module: row.module,
      description: row.description,
      ipAddress: row.ipAddress,
      userAgent: row.userAgent,
      entityType: row.entityType,
      entityId: row.entityId,
      oldValues: row.oldValues as Record<string, unknown> | null,
      newValues: row.newValues as Record<string, unknown> | null,
      createdAt: row.createdAt,
    }
  }
}
