import type { Database } from '@/shared/infra/database/connection'
import { CreateNotificationUseCase } from '../application/use-cases/create-notification.use-case'
import { GetUnreadCountUseCase } from '../application/use-cases/get-unread-count.use-case'
import { ListNotificationsUseCase } from '../application/use-cases/list-notifications.use-case'
import { MarkAllAsReadUseCase } from '../application/use-cases/mark-all-as-read.use-case'
import { MarkAsReadUseCase } from '../application/use-cases/mark-as-read.use-case'
import type { NotificationBroadcaster } from '../domain/notification.entity'
import { DrizzleNotificationRepository } from './repositories/drizzle-notification.repository'
import { getGlobalSSEManager } from './sse-connection-manager'

export function createNotificationDependencies(
  db: Database,
  broadcaster?: NotificationBroadcaster
) {
  const repository = new DrizzleNotificationRepository(db)
  const bc = broadcaster ?? getGlobalSSEManager()

  return {
    repository,
    broadcaster: bc,
    useCases: {
      listNotifications: new ListNotificationsUseCase(repository),
      getUnreadCount: new GetUnreadCountUseCase(repository),
      markAsRead: new MarkAsReadUseCase(repository),
      markAllAsRead: new MarkAllAsReadUseCase(repository),
      createNotification: new CreateNotificationUseCase(repository, bc),
    },
  }
}

export type NotificationDependencies = ReturnType<typeof createNotificationDependencies>
