import { beforeEach, describe, expect, it } from 'bun:test'
import { ListNotificationsUseCase } from '@/notifications/application/use-cases/list-notifications.use-case'
import {
  createUserNotification,
  resetNotificationFactory,
} from '../../../factories/notification.factory'
import { createMockNotificationRepository } from '../../../mocks/notification.repository.mock'

describe('ListNotificationsUseCase', () => {
  let useCase: ListNotificationsUseCase
  let mockRepo: ReturnType<typeof createMockNotificationRepository>

  beforeEach(() => {
    resetNotificationFactory()
    mockRepo = createMockNotificationRepository()
    useCase = new ListNotificationsUseCase(mockRepo)
  })

  it('should return paginated notifications with default limit', async () => {
    const notifications = [createUserNotification(), createUserNotification()]
    mockRepo._setFindByUserIdResult({ notifications, total: 2 })

    const result = await useCase.execute({ userId: 'user-1' })

    expect(result.notifications).toHaveLength(2)
    expect(result.total).toBe(2)
    expect(mockRepo.findByUserId).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-1', limit: 20, offset: 0 })
    )
  })

  it('should pass custom limit and offset', async () => {
    mockRepo._setFindByUserIdResult({ notifications: [], total: 0 })

    await useCase.execute({ userId: 'user-1', limit: 10, offset: 5 })

    expect(mockRepo.findByUserId).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 10, offset: 5 })
    )
  })

  it('should pass unreadOnly filter', async () => {
    mockRepo._setFindByUserIdResult({ notifications: [], total: 0 })

    await useCase.execute({ userId: 'user-1', unreadOnly: true })

    expect(mockRepo.findByUserId).toHaveBeenCalledWith(
      expect.objectContaining({ unreadOnly: true })
    )
  })

  it('should return empty result when no notifications', async () => {
    mockRepo._setFindByUserIdResult({ notifications: [], total: 0 })

    const result = await useCase.execute({ userId: 'user-1' })

    expect(result.notifications).toHaveLength(0)
    expect(result.total).toBe(0)
  })
})
