import type { NotificationRepository } from '../../domain/notification.repository'

export class MarkAllAsReadUseCase {
  constructor(private readonly repository: NotificationRepository) {}

  async execute(userId: string): Promise<number> {
    return this.repository.markAllAsRead(userId)
  }
}
