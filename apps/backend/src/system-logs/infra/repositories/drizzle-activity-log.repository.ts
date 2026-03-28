import { and, count, desc, eq, gte, lte } from 'drizzle-orm'
import type { Database } from '@/shared/infra/database/connection'
import { activityLogs } from '@/shared/infra/database/schema/system'
import type {
  ActivityLog,
  ListActivityLogsInput,
  ListActivityLogsResult,
} from '../../domain/activity-log.entity'
import type { ActivityLogRepository } from '../../domain/activity-log.repository'

/**
 * Drizzle ORM implementation of ActivityLogRepository
 */
export class DrizzleActivityLogRepository implements ActivityLogRepository {
  constructor(private readonly db: Database) {}

  async findAll(input: ListActivityLogsInput): Promise<ListActivityLogsResult> {
    const conditions = this.buildConditions(input)

    const [logs, totalResult] = await Promise.all([
      this.db
        .select()
        .from(activityLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(activityLogs.occurredOn))
        .limit(input.limit ?? 50)
        .offset(input.offset ?? 0),
      this.db
        .select({ count: count() })
        .from(activityLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined),
    ])

    return {
      logs: logs.map(this.mapToEntity),
      total: totalResult[0]?.count ?? 0,
    }
  }

  async count(input: Omit<ListActivityLogsInput, 'limit' | 'offset'>): Promise<number> {
    const conditions = this.buildConditions(input)

    const result = await this.db
      .select({ count: count() })
      .from(activityLogs)
      .where(conditions.length > 0 ? and(...conditions) : undefined)

    return result[0]?.count ?? 0
  }

  async findByEntity(
    entity: string,
    input: ListActivityLogsInput
  ): Promise<ListActivityLogsResult> {
    return this.findAll({ ...input, entity })
  }

  async findByEntityAndId(
    entity: string,
    entityId: string,
    input: ListActivityLogsInput
  ): Promise<ListActivityLogsResult> {
    return this.findAll({ ...input, entity, entityId })
  }

  async findAllForExport(
    input: Omit<ListActivityLogsInput, 'limit' | 'offset'>
  ): Promise<ActivityLog[]> {
    const conditions = this.buildConditions(input)

    const logs = await this.db
      .select()
      .from(activityLogs)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(activityLogs.occurredOn))
      .limit(10000) // Safety limit for exports

    return logs.map(this.mapToEntity)
  }

  async getEntityTypes(): Promise<string[]> {
    const result = await this.db
      .selectDistinct({ entity: activityLogs.entity })
      .from(activityLogs)
      .orderBy(activityLogs.entity)

    return result.map((r) => r.entity)
  }

  async getActions(): Promise<string[]> {
    const result = await this.db
      .selectDistinct({ action: activityLogs.action })
      .from(activityLogs)
      .orderBy(activityLogs.action)

    return result.map((r) => r.action)
  }

  /**
   * Build query conditions from input filters
   */
  private buildConditions(input: Omit<ListActivityLogsInput, 'limit' | 'offset'>) {
    const conditions = []

    if (input.entity) {
      conditions.push(eq(activityLogs.entity, input.entity))
    }

    if (input.action) {
      conditions.push(eq(activityLogs.action, input.action))
    }

    if (input.entityId) {
      conditions.push(eq(activityLogs.entityId, input.entityId))
    }

    if (input.from) {
      conditions.push(gte(activityLogs.occurredOn, input.from))
    }

    if (input.to) {
      conditions.push(lte(activityLogs.occurredOn, input.to))
    }

    return conditions
  }

  /**
   * Map database row to domain entity
   */
  private mapToEntity(row: typeof activityLogs.$inferSelect): ActivityLog {
    return {
      id: row.id,
      eventId: row.eventId,
      action: row.action,
      entity: row.entity,
      entityId: row.entityId,
      details: row.details as Record<string, unknown> | null,
      occurredOn: row.occurredOn,
      createdAt: row.createdAt,
    }
  }
}
