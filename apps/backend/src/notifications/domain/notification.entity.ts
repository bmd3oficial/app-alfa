export type NotificationType =
  | 'contract_expiring'
  | 'vehicle_docs_expiring'
  | 'driver_cnh_expiring'
  | 'incident_created'

export type NotificationEntityType = 'contract' | 'vehicle' | 'driver' | 'incident'

export interface Notification {
  id: number
  type: NotificationType
  title: string
  message: string
  entityType: NotificationEntityType | null
  entityId: string | null
  metadata: Record<string, unknown> | null
  deduplicationKey: string | null
  createdAt: Date
}

export interface UserNotification {
  id: number
  userId: string
  notificationId: number
  read: boolean
  readAt: Date | null
  createdAt: Date
  notification: Notification
}

export interface CreateNotificationInput {
  type: NotificationType
  title: string
  message: string
  entityType?: NotificationEntityType
  entityId?: string
  metadata?: Record<string, unknown>
  deduplicationKey?: string
  targetUserIds: string[]
}

export interface ListNotificationsInput {
  userId: string
  limit?: number
  offset?: number
  unreadOnly?: boolean
}

export interface ListNotificationsResult {
  notifications: UserNotification[]
  total: number
}

export interface NotificationBroadcaster {
  broadcast(userIds: string[], data: Record<string, unknown>): void
}
