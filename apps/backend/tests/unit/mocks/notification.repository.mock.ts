import { mock } from 'bun:test'
import type {
  ListNotificationsResult,
  Notification,
} from '@/notifications/domain/notification.entity'
import type { NotificationRepository } from '@/notifications/domain/notification.repository'

export function createMockNotificationRepository() {
  let createResult: Notification | null = null
  let findByUserIdResult: ListNotificationsResult = { notifications: [], total: 0 }
  let unreadCountResult = 0
  let markAsReadResult = false
  let markAllAsReadResult = 0
  let findExistingByDeduplicationKeyResult: Notification | null = null

  const mockRepo: NotificationRepository & {
    _setCreateResult: (result: Notification) => void
    _setFindByUserIdResult: (result: ListNotificationsResult) => void
    _setUnreadCountResult: (result: number) => void
    _setMarkAsReadResult: (result: boolean) => void
    _setMarkAllAsReadResult: (result: number) => void
    _setFindExistingByDeduplicationKeyResult: (result: Notification | null) => void
    _reset: () => void
  } = {
    create: mock(async () => createResult!),
    createUserNotifications: mock(async () => {}),
    findByUserId: mock(async () => findByUserIdResult),
    getUnreadCount: mock(async () => unreadCountResult),
    markAsRead: mock(async () => markAsReadResult),
    markAllAsRead: mock(async () => markAllAsReadResult),
    findExistingByDeduplicationKey: mock(async () => findExistingByDeduplicationKeyResult),

    _setCreateResult: (result: Notification) => {
      createResult = result
    },
    _setFindByUserIdResult: (result: ListNotificationsResult) => {
      findByUserIdResult = result
    },
    _setUnreadCountResult: (result: number) => {
      unreadCountResult = result
    },
    _setMarkAsReadResult: (result: boolean) => {
      markAsReadResult = result
    },
    _setMarkAllAsReadResult: (result: number) => {
      markAllAsReadResult = result
    },
    _setFindExistingByDeduplicationKeyResult: (result: Notification | null) => {
      findExistingByDeduplicationKeyResult = result
    },
    _reset: () => {
      createResult = null
      findByUserIdResult = { notifications: [], total: 0 }
      unreadCountResult = 0
      markAsReadResult = false
      markAllAsReadResult = 0
      findExistingByDeduplicationKeyResult = null
      ;(mockRepo.create as ReturnType<typeof mock>).mockClear()
      ;(mockRepo.createUserNotifications as ReturnType<typeof mock>).mockClear()
      ;(mockRepo.findByUserId as ReturnType<typeof mock>).mockClear()
      ;(mockRepo.getUnreadCount as ReturnType<typeof mock>).mockClear()
      ;(mockRepo.markAsRead as ReturnType<typeof mock>).mockClear()
      ;(mockRepo.markAllAsRead as ReturnType<typeof mock>).mockClear()
      ;(mockRepo.findExistingByDeduplicationKey as ReturnType<typeof mock>).mockClear()
    },
  }

  return mockRepo
}
