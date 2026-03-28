import type {
  CreateNotificationInput,
  NotificationBroadcaster,
} from '../../domain/notification.entity'
import type { NotificationRepository } from '../../domain/notification.repository'

export class CreateNotificationUseCase {
  constructor(
    private readonly repository: NotificationRepository,
    private readonly broadcaster: NotificationBroadcaster
  ) {}

  async execute(input: CreateNotificationInput): Promise<void> {
    if (input.deduplicationKey) {
      const existing = await this.repository.findExistingByDeduplicationKey(input.deduplicationKey)
      if (existing) return
    }

    const notification = await this.repository.create({
      type: input.type,
      title: input.title,
      message: input.message,
      entityType: input.entityType,
      entityId: input.entityId,
      metadata: input.metadata,
      deduplicationKey: input.deduplicationKey,
    })

    await this.repository.createUserNotifications(notification.id, input.targetUserIds)

    this.broadcaster.broadcast(input.targetUserIds, {
      type: 'new_notification',
      notification: {
        id: notification.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        entityType: notification.entityType,
        entityId: notification.entityId,
        metadata: notification.metadata,
        createdAt: notification.createdAt.toISOString(),
      },
    })
  }
}
