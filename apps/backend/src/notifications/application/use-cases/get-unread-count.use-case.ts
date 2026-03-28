import type { NotificationRepository } from '../../domain/notification.repository'

export class GetUnreadCountUseCase {
  constructor(private readonly repository: NotificationRepository) {}

  async execute(userId: string): Promise<number> {
    return this.repository.getUnreadCount(userId)
  }
}
