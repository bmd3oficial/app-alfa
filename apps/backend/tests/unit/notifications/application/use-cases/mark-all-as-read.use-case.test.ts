import { beforeEach, describe, expect, it } from 'bun:test'
import { MarkAllAsReadUseCase } from '@/notifications/application/use-cases/mark-all-as-read.use-case'
import { createMockNotificationRepository } from '../../../mocks/notification.repository.mock'

describe('MarkAllAsReadUseCase', () => {
  let useCase: MarkAllAsReadUseCase
  let mockRepo: ReturnType<typeof createMockNotificationRepository>

  beforeEach(() => {
    mockRepo = createMockNotificationRepository()
    useCase = new MarkAllAsReadUseCase(mockRepo)
  })

  it('should mark all notifications as read and return count', async () => {
    mockRepo._setMarkAllAsReadResult(3)

    const count = await useCase.execute('user-1')

    expect(count).toBe(3)
    expect(mockRepo.markAllAsRead).toHaveBeenCalledWith('user-1')
  })

  it('should return 0 when no unread notifications', async () => {
    mockRepo._setMarkAllAsReadResult(0)

    const count = await useCase.execute('user-1')

    expect(count).toBe(0)
  })
})
