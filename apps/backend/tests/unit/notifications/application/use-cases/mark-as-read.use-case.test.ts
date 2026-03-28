import { beforeEach, describe, expect, it } from 'bun:test'
import { MarkAsReadUseCase } from '@/notifications/application/use-cases/mark-as-read.use-case'
import { NotificationNotFoundError } from '@/notifications/domain/notification.errors'
import { createMockNotificationRepository } from '../../../mocks/notification.repository.mock'

describe('MarkAsReadUseCase', () => {
  let useCase: MarkAsReadUseCase
  let mockRepo: ReturnType<typeof createMockNotificationRepository>

  beforeEach(() => {
    mockRepo = createMockNotificationRepository()
    useCase = new MarkAsReadUseCase(mockRepo)
  })

  it('should mark notification as read', async () => {
    mockRepo._setMarkAsReadResult(true)

    await useCase.execute({ userId: 'user-1', notificationId: 1 })

    expect(mockRepo.markAsRead).toHaveBeenCalledWith('user-1', 1)
  })

  it('should throw NotificationNotFoundError when notification does not exist', async () => {
    mockRepo._setMarkAsReadResult(false)

    await expect(useCase.execute({ userId: 'user-1', notificationId: 999 })).rejects.toThrow(
      NotificationNotFoundError
    )
  })
})
