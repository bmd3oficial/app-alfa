import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { CreateNotificationUseCase } from '@/notifications/application/use-cases/create-notification.use-case'
import type { NotificationBroadcaster } from '@/notifications/domain/notification.entity'
import {
  createNotification,
  resetNotificationFactory,
} from '../../../factories/notification.factory'
import { createMockNotificationRepository } from '../../../mocks/notification.repository.mock'

function createMockBroadcaster(): NotificationBroadcaster & { broadcast: ReturnType<typeof mock> } {
  return {
    broadcast: mock(() => {}),
  }
}

describe('CreateNotificationUseCase', () => {
  let useCase: CreateNotificationUseCase
  let mockRepo: ReturnType<typeof createMockNotificationRepository>
  let mockBroadcaster: ReturnType<typeof createMockBroadcaster>

  beforeEach(() => {
    resetNotificationFactory()
    mockRepo = createMockNotificationRepository()
    mockBroadcaster = createMockBroadcaster()
    useCase = new CreateNotificationUseCase(mockRepo, mockBroadcaster)
  })

  it('should create notification and fan out to target users', async () => {
    const notification = createNotification({ id: 1 })
    mockRepo._setCreateResult(notification)

    await useCase.execute({
      type: 'contract_expiring',
      title: 'Contract expiring',
      message: 'Contract 123 expires soon',
      entityType: 'contract',
      entityId: '123',
      targetUserIds: ['user-1', 'user-2'],
    })

    expect(mockRepo.create).toHaveBeenCalledTimes(1)
    expect(mockRepo.createUserNotifications).toHaveBeenCalledWith(1, ['user-1', 'user-2'])
    expect(mockBroadcaster.broadcast).toHaveBeenCalledWith(
      ['user-1', 'user-2'],
      expect.objectContaining({ type: 'new_notification' })
    )
  })

  it('should skip creation when deduplication key already exists', async () => {
    const existing = createNotification({ deduplicationKey: 'contract_expiring:1' })
    mockRepo._setFindExistingByDeduplicationKeyResult(existing)

    await useCase.execute({
      type: 'contract_expiring',
      title: 'Test',
      message: 'Test',
      deduplicationKey: 'contract_expiring:1',
      targetUserIds: ['user-1'],
    })

    expect(mockRepo.findExistingByDeduplicationKey).toHaveBeenCalledWith('contract_expiring:1')
    expect(mockRepo.create).not.toHaveBeenCalled()
    expect(mockRepo.createUserNotifications).not.toHaveBeenCalled()
    expect(mockBroadcaster.broadcast).not.toHaveBeenCalled()
  })

  it('should create notification when deduplication key does not exist', async () => {
    mockRepo._setFindExistingByDeduplicationKeyResult(null)
    const notification = createNotification({ id: 5 })
    mockRepo._setCreateResult(notification)

    await useCase.execute({
      type: 'incident_created',
      title: 'New incident',
      message: 'Incident #1',
      deduplicationKey: 'incident:1',
      targetUserIds: ['user-1'],
    })

    expect(mockRepo.create).toHaveBeenCalledTimes(1)
    expect(mockRepo.createUserNotifications).toHaveBeenCalledWith(5, ['user-1'])
  })

  it('should not check deduplication when no key provided', async () => {
    const notification = createNotification({ id: 10 })
    mockRepo._setCreateResult(notification)

    await useCase.execute({
      type: 'incident_created',
      title: 'Test',
      message: 'Test',
      targetUserIds: ['user-1'],
    })

    expect(mockRepo.findExistingByDeduplicationKey).not.toHaveBeenCalled()
    expect(mockRepo.create).toHaveBeenCalledTimes(1)
  })
})
