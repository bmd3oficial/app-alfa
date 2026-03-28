import { beforeEach, describe, expect, it } from 'bun:test'
import { GetUnreadCountUseCase } from '@/notifications/application/use-cases/get-unread-count.use-case'
import { createMockNotificationRepository } from '../../../mocks/notification.repository.mock'

describe('GetUnreadCountUseCase', () => {
  let useCase: GetUnreadCountUseCase
  let mockRepo: ReturnType<typeof createMockNotificationRepository>

  beforeEach(() => {
    mockRepo = createMockNotificationRepository()
    useCase = new GetUnreadCountUseCase(mockRepo)
  })

  it('should return unread count for user', async () => {
    mockRepo._setUnreadCountResult(5)

    const count = await useCase.execute('user-1')

    expect(count).toBe(5)
    expect(mockRepo.getUnreadCount).toHaveBeenCalledWith('user-1')
  })

  it('should return 0 when no unread notifications', async () => {
    mockRepo._setUnreadCountResult(0)

    const count = await useCase.execute('user-1')

    expect(count).toBe(0)
  })
})
