import type {
  ListNotificationsInput,
  ListNotificationsResult,
  Notification,
  NotificationType,
} from './notification.entity'

export interface NotificationRepository {
  create(input: {
    type: NotificationType
    title: string
    message: string
    entityType?: string
    entityId?: string
    metadata?: Record<string, unknown>
    deduplicationKey?: string
  }): Promise<Notification>

  createUserNotifications(notificationId: number, userIds: string[]): Promise<void>

  findByUserId(input: ListNotificationsInput): Promise<ListNotificationsResult>

  getUnreadCount(userId: string): Promise<number>

  markAsRead(userId: string, notificationId: number): Promise<boolean>

  markAllAsRead(userId: string): Promise<number>

  findExistingByDeduplicationKey(key: string): Promise<Notification | null>
}
