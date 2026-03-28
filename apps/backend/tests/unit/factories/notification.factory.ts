import type { Notification, UserNotification } from '@/notifications/domain/notification.entity'

let counter = 0

export function resetNotificationFactory(): void {
  counter = 0
}

export function createNotification(overrides: Partial<Notification> = {}): Notification {
  counter++
  return {
    id: overrides.id ?? counter,
    type: overrides.type ?? 'contract_expiring',
    title: overrides.title ?? `Notification ${counter}`,
    message: overrides.message ?? `Message ${counter}`,
    entityType: overrides.entityType ?? null,
    entityId: overrides.entityId ?? null,
    metadata: overrides.metadata ?? null,
    deduplicationKey: overrides.deduplicationKey ?? null,
    createdAt: overrides.createdAt ?? new Date(),
  }
}

export function createUserNotification(
  overrides: Partial<UserNotification> = {}
): UserNotification {
  counter++
  const notification = overrides.notification ?? createNotification()
  return {
    id: overrides.id ?? counter,
    userId: overrides.userId ?? `user-${counter}`,
    notificationId: overrides.notificationId ?? notification.id,
    read: overrides.read ?? false,
    readAt: overrides.readAt ?? null,
    createdAt: overrides.createdAt ?? new Date(),
    notification,
  }
}
