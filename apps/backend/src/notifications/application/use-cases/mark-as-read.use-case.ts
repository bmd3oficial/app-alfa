import { NotificationNotFoundError } from '../../domain/notification.errors'
import type { NotificationRepository } from '../../domain/notification.repository'

export class MarkAsReadUseCase {
  constructor(private readonly repository: NotificationRepository) {}

  async execute(input: { userId: string; notificationId: number }): Promise<void> {
    const updated = await this.repository.markAsRead(input.userId, input.notificationId)
    if (!updated) {
      throw new NotificationNotFoundError(input.notificationId)
    }
  }
}
