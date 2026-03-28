import { and, count, desc, eq } from 'drizzle-orm'
import type { Database } from '@/shared/infra/database/connection'
import { notifications, userNotifications } from '@/shared/infra/database/schema/system'
import type {
  ListNotificationsInput,
  ListNotificationsResult,
  Notification,
  NotificationEntityType,
  NotificationType,
  UserNotification,
} from '../../domain/notification.entity'
import type { NotificationRepository } from '../../domain/notification.repository'

export class DrizzleNotificationRepository implements NotificationRepository {
  constructor(private readonly db: Database) {}

  async create(input: {
    type: NotificationType
    title: string
    message: string
    entityType?: string
    entityId?: string
    metadata?: Record<string, unknown>
    deduplicationKey?: string
  }): Promise<Notification> {
    const result = await this.db
      .insert(notifications)
      .values({
        type: input.type,
        title: input.title,
        message: input.message,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        metadata: input.metadata ?? null,
        deduplicationKey: input.deduplicationKey ?? null,
      })
      .returning()

    return this.mapNotification(result[0]!)
  }

  async createUserNotifications(notificationId: number, userIds: string[]): Promise<void> {
    if (userIds.length === 0) return

    await this.db.insert(userNotifications).values(
      userIds.map((userId) => ({
        userId,
        notificationId,
      }))
    )
  }

  async findByUserId(input: ListNotificationsInput): Promise<ListNotificationsResult> {
    const conditions = [eq(userNotifications.userId, input.userId)]

    if (input.unreadOnly) {
      conditions.push(eq(userNotifications.read, false))
    }

    const whereClause = and(...conditions)

    const [rows, totalResult] = await Promise.all([
      this.db
        .select({
          id: userNotifications.id,
          userId: userNotifications.userId,
          notificationId: userNotifications.notificationId,
          read: userNotifications.read,
          readAt: userNotifications.readAt,
          createdAt: userNotifications.createdAt,
          notification: {
            id: notifications.id,
            type: notifications.type,
            title: notifications.title,
            message: notifications.message,
            entityType: notifications.entityType,
            entityId: notifications.entityId,
            metadata: notifications.metadata,
            deduplicationKey: notifications.deduplicationKey,
            createdAt: notifications.createdAt,
          },
        })
        .from(userNotifications)
        .innerJoin(notifications, eq(userNotifications.notificationId, notifications.id))
        .where(whereClause)
        .orderBy(desc(userNotifications.createdAt))
        .limit(input.limit ?? 20)
        .offset(input.offset ?? 0),
      this.db.select({ count: count() }).from(userNotifications).where(whereClause),
    ])

    return {
      notifications: rows.map((row) => this.mapUserNotification(row)),
      total: totalResult[0]?.count ?? 0,
    }
  }

  async getUnreadCount(userId: string): Promise<number> {
    const result = await this.db
      .select({ count: count() })
      .from(userNotifications)
      .where(and(eq(userNotifications.userId, userId), eq(userNotifications.read, false)))

    return result[0]?.count ?? 0
  }

  async markAsRead(userId: string, notificationId: number): Promise<boolean> {
    const result = await this.db
      .update(userNotifications)
      .set({ read: true, readAt: new Date() })
      .where(
        and(
          eq(userNotifications.userId, userId),
          eq(userNotifications.notificationId, notificationId),
          eq(userNotifications.read, false)
        )
      )
      .returning({ id: userNotifications.id })

    return result.length > 0
  }

  async markAllAsRead(userId: string): Promise<number> {
    const result = await this.db
      .update(userNotifications)
      .set({ read: true, readAt: new Date() })
      .where(and(eq(userNotifications.userId, userId), eq(userNotifications.read, false)))
      .returning({ id: userNotifications.id })

    return result.length
  }

  async findExistingByDeduplicationKey(key: string): Promise<Notification | null> {
    const result = await this.db
      .select()
      .from(notifications)
      .where(eq(notifications.deduplicationKey, key))
      .limit(1)

    return result[0] ? this.mapNotification(result[0]) : null
  }

  private mapNotification(row: typeof notifications.$inferSelect): Notification {
    return {
      id: row.id,
      type: row.type as NotificationType,
      title: row.title,
      message: row.message,
      entityType: row.entityType as NotificationEntityType | null,
      entityId: row.entityId,
      metadata: row.metadata as Record<string, unknown> | null,
      deduplicationKey: row.deduplicationKey,
      createdAt: row.createdAt,
    }
  }

  private mapUserNotification(row: {
    id: number
    userId: string
    notificationId: number
    read: boolean
    readAt: Date | null
    createdAt: Date
    notification: {
      id: number
      type: string
      title: string
      message: string
      entityType: string | null
      entityId: string | null
      metadata: unknown
      deduplicationKey: string | null
      createdAt: Date
    }
  }): UserNotification {
    return {
      id: row.id,
      userId: row.userId,
      notificationId: row.notificationId,
      read: row.read,
      readAt: row.readAt,
      createdAt: row.createdAt,
      notification: {
        id: row.notification.id,
        type: row.notification.type as NotificationType,
        title: row.notification.title,
        message: row.notification.message,
        entityType: row.notification.entityType as NotificationEntityType | null,
        entityId: row.notification.entityId,
        metadata: row.notification.metadata as Record<string, unknown> | null,
        deduplicationKey: row.notification.deduplicationKey,
        createdAt: row.notification.createdAt,
      },
    }
  }
}
