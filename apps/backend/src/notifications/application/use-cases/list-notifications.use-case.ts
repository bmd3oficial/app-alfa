import type {
  ListNotificationsInput,
  ListNotificationsResult,
} from '../../domain/notification.entity'
import type { NotificationRepository } from '../../domain/notification.repository'

export class ListNotificationsUseCase {
  constructor(private readonly repository: NotificationRepository) {}

  async execute(input: ListNotificationsInput): Promise<ListNotificationsResult> {
    return this.repository.findByUserId({
      userId: input.userId,
      limit: input.limit ?? 20,
      offset: input.offset ?? 0,
      unreadOnly: input.unreadOnly,
    })
  }
}
