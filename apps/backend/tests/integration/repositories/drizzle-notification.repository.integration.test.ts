/**
 * Integration Tests: DrizzleNotificationRepository
 *
 * Tests the DrizzleNotificationRepository against a real PostgreSQL database.
 * Covers all CRUD operations: create, createUserNotifications, findByUserId,
 * getUnreadCount, markAsRead, markAllAsRead, findExistingByDeduplicationKey.
 *
 * Each test creates its own data and cleans up after itself.
 * Cleanup order: user_notifications first (FK child), then notifications.
 */

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'bun:test'
import { DrizzleUserRepository } from '@/enterprise/identity/infrastructure/repositories/drizzle-user.repository'
import { DrizzleNotificationRepository } from '@/notifications/infra/repositories/drizzle-notification.repository'
import {
  cleanSpecificTables,
  setupTestDb,
  type TestDatabase,
  teardownTestDb,
} from '../../helpers/test-db'

describe('DrizzleNotificationRepository (Integration)', () => {
  let db: TestDatabase
  let repository: DrizzleNotificationRepository
  let userRepository: DrizzleUserRepository
  const createdUserIds: string[] = []

  beforeAll(async () => {
    db = await setupTestDb()
    repository = new DrizzleNotificationRepository(db)
    userRepository = new DrizzleUserRepository(db)
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  afterEach(async () => {
    // Clean children first (FK order)
    await cleanSpecificTables(['user_notifications', 'notifications'])
    // Clean test users
    if (createdUserIds.length > 0) {
      try {
        await userRepository.deleteByIds([...createdUserIds])
      } catch {
        // Ignore cleanup errors
      }
      createdUserIds.length = 0
    }
  })

  // Helper: create a test user and track for cleanup
  let userCounter = 0
  async function createTestUser(name = 'Test User') {
    userCounter++
    const user = await userRepository.create({
      name,
      email: `notif-test-${userCounter}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@test.com`,
    })
    createdUserIds.push(user.id)
    return user
  }

  // ==========================================================================
  // create
  // ==========================================================================
  describe('create', () => {
    it('should create notification with all fields', async () => {
      const notification = await repository.create({
        type: 'contract_expiring',
        title: 'Contract expiring soon',
        message: 'Contract #123 expires in 7 days',
        entityType: 'contract',
        entityId: '123',
        metadata: { daysRemaining: 7 },
        deduplicationKey: 'contract_expiring:123',
      })

      expect(notification.id).toBeGreaterThan(0)
      expect(notification.type).toBe('contract_expiring')
      expect(notification.title).toBe('Contract expiring soon')
      expect(notification.message).toBe('Contract #123 expires in 7 days')
      expect(notification.entityType).toBe('contract')
      expect(notification.entityId).toBe('123')
      expect(notification.metadata).toEqual({ daysRemaining: 7 })
      expect(notification.deduplicationKey).toBe('contract_expiring:123')
      expect(notification.createdAt).toBeInstanceOf(Date)
    })

    it('should create notification with minimal fields', async () => {
      const notification = await repository.create({
        type: 'incident_created',
        title: 'New incident',
        message: 'An incident was reported',
      })

      expect(notification.id).toBeGreaterThan(0)
      expect(notification.entityType).toBeNull()
      expect(notification.entityId).toBeNull()
      expect(notification.metadata).toBeNull()
      expect(notification.deduplicationKey).toBeNull()
    })
  })

  // ==========================================================================
  // createUserNotifications
  // ==========================================================================
  describe('createUserNotifications', () => {
    it('should create user_notifications for multiple users', async () => {
      const user1 = await createTestUser('User 1')
      const user2 = await createTestUser('User 2')
      const notification = await repository.create({
        type: 'contract_expiring',
        title: 'Test',
        message: 'Test message',
      })

      await repository.createUserNotifications(notification.id, [user1.id, user2.id])

      // Verify both users see the notification
      const result1 = await repository.findByUserId({ userId: user1.id })
      const result2 = await repository.findByUserId({ userId: user2.id })

      expect(result1.total).toBe(1)
      expect(result1.notifications[0].notificationId).toBe(notification.id)
      expect(result2.total).toBe(1)
      expect(result2.notifications[0].notificationId).toBe(notification.id)
    })

    it('should not fail for empty userIds array', async () => {
      const notification = await repository.create({
        type: 'incident_created',
        title: 'Test',
        message: 'Test message',
      })

      // Should not throw
      await repository.createUserNotifications(notification.id, [])
    })
  })

  // ==========================================================================
  // findByUserId
  // ==========================================================================
  describe('findByUserId', () => {
    it('should return paginated notifications with notification details', async () => {
      const user = await createTestUser()
      const n1 = await repository.create({
        type: 'contract_expiring',
        title: 'First',
        message: 'Msg 1',
      })
      const n2 = await repository.create({
        type: 'incident_created',
        title: 'Second',
        message: 'Msg 2',
      })
      await repository.createUserNotifications(n1.id, [user.id])
      await repository.createUserNotifications(n2.id, [user.id])

      const result = await repository.findByUserId({ userId: user.id, limit: 20, offset: 0 })

      expect(result.total).toBe(2)
      expect(result.notifications).toHaveLength(2)
      // Should include notification details
      expect(result.notifications[0].notification).toBeDefined()
      expect(result.notifications[0].notification.title).toBeDefined()
    })

    it('should respect limit and offset', async () => {
      const user = await createTestUser()
      for (let i = 0; i < 5; i++) {
        const n = await repository.create({
          type: 'contract_expiring',
          title: `Notif ${i}`,
          message: `Msg ${i}`,
        })
        await repository.createUserNotifications(n.id, [user.id])
      }

      const page1 = await repository.findByUserId({ userId: user.id, limit: 2, offset: 0 })
      const page2 = await repository.findByUserId({ userId: user.id, limit: 2, offset: 2 })

      expect(page1.notifications).toHaveLength(2)
      expect(page2.notifications).toHaveLength(2)
      expect(page1.total).toBe(5)
      expect(page2.total).toBe(5)
    })

    it('should filter by unreadOnly', async () => {
      const user = await createTestUser()
      const n1 = await repository.create({
        type: 'contract_expiring',
        title: 'Unread',
        message: 'Msg',
      })
      const n2 = await repository.create({
        type: 'incident_created',
        title: 'Will be read',
        message: 'Msg',
      })
      await repository.createUserNotifications(n1.id, [user.id])
      await repository.createUserNotifications(n2.id, [user.id])
      // Mark second as read
      await repository.markAsRead(user.id, n2.id)

      const unreadOnly = await repository.findByUserId({ userId: user.id, unreadOnly: true })
      const all = await repository.findByUserId({ userId: user.id })

      expect(unreadOnly.total).toBe(1)
      expect(unreadOnly.notifications[0].notificationId).toBe(n1.id)
      expect(all.total).toBe(2)
    })

    it('should return empty result for user with no notifications', async () => {
      const user = await createTestUser()

      const result = await repository.findByUserId({ userId: user.id })

      expect(result.total).toBe(0)
      expect(result.notifications).toHaveLength(0)
    })
  })

  // ==========================================================================
  // getUnreadCount
  // ==========================================================================
  describe('getUnreadCount', () => {
    it('should return count of unread notifications', async () => {
      const user = await createTestUser()
      const n1 = await repository.create({ type: 'contract_expiring', title: 'N1', message: 'Msg' })
      const n2 = await repository.create({ type: 'contract_expiring', title: 'N2', message: 'Msg' })
      const n3 = await repository.create({ type: 'incident_created', title: 'N3', message: 'Msg' })
      await repository.createUserNotifications(n1.id, [user.id])
      await repository.createUserNotifications(n2.id, [user.id])
      await repository.createUserNotifications(n3.id, [user.id])

      // Mark one as read
      await repository.markAsRead(user.id, n1.id)

      const count = await repository.getUnreadCount(user.id)

      expect(count).toBe(2)
    })

    it('should return 0 when all are read', async () => {
      const user = await createTestUser()
      const n = await repository.create({ type: 'contract_expiring', title: 'N', message: 'Msg' })
      await repository.createUserNotifications(n.id, [user.id])
      await repository.markAsRead(user.id, n.id)

      const count = await repository.getUnreadCount(user.id)

      expect(count).toBe(0)
    })

    it('should return 0 for user with no notifications', async () => {
      const count = await repository.getUnreadCount('non-existent-user')
      expect(count).toBe(0)
    })
  })

  // ==========================================================================
  // markAsRead
  // ==========================================================================
  describe('markAsRead', () => {
    it('should mark a single notification as read', async () => {
      const user = await createTestUser()
      const n = await repository.create({
        type: 'contract_expiring',
        title: 'Test',
        message: 'Msg',
      })
      await repository.createUserNotifications(n.id, [user.id])

      const result = await repository.markAsRead(user.id, n.id)

      expect(result).toBe(true)

      // Verify it's now read
      const notifications = await repository.findByUserId({ userId: user.id })
      expect(notifications.notifications[0].read).toBe(true)
      expect(notifications.notifications[0].readAt).toBeInstanceOf(Date)
    })

    it('should return false when notification does not exist', async () => {
      const result = await repository.markAsRead('non-existent-user', 999999)
      expect(result).toBe(false)
    })

    it('should return false when already read', async () => {
      const user = await createTestUser()
      const n = await repository.create({
        type: 'contract_expiring',
        title: 'Test',
        message: 'Msg',
      })
      await repository.createUserNotifications(n.id, [user.id])

      // Mark as read first time
      await repository.markAsRead(user.id, n.id)
      // Try again
      const result = await repository.markAsRead(user.id, n.id)

      expect(result).toBe(false) // Already read, no update
    })
  })

  // ==========================================================================
  // markAllAsRead
  // ==========================================================================
  describe('markAllAsRead', () => {
    it('should mark all unread notifications as read and return count', async () => {
      const user = await createTestUser()
      const n1 = await repository.create({ type: 'contract_expiring', title: 'N1', message: 'Msg' })
      const n2 = await repository.create({ type: 'incident_created', title: 'N2', message: 'Msg' })
      const n3 = await repository.create({ type: 'contract_expiring', title: 'N3', message: 'Msg' })
      await repository.createUserNotifications(n1.id, [user.id])
      await repository.createUserNotifications(n2.id, [user.id])
      await repository.createUserNotifications(n3.id, [user.id])

      // Mark one as already read
      await repository.markAsRead(user.id, n1.id)

      const count = await repository.markAllAsRead(user.id)

      expect(count).toBe(2) // n2 and n3 were unread

      // Verify all are now read
      const unreadCount = await repository.getUnreadCount(user.id)
      expect(unreadCount).toBe(0)
    })

    it('should return 0 when no unread notifications', async () => {
      const user = await createTestUser()
      const count = await repository.markAllAsRead(user.id)
      expect(count).toBe(0)
    })
  })

  // ==========================================================================
  // findExistingByDeduplicationKey
  // ==========================================================================
  describe('findExistingByDeduplicationKey', () => {
    it('should find notification by deduplication key', async () => {
      await repository.create({
        type: 'contract_expiring',
        title: 'Expiring',
        message: 'Contract #123',
        deduplicationKey: 'contract_expiring:123',
      })

      const found = await repository.findExistingByDeduplicationKey('contract_expiring:123')

      expect(found).not.toBeNull()
      expect(found!.deduplicationKey).toBe('contract_expiring:123')
      expect(found!.title).toBe('Expiring')
    })

    it('should return null when deduplication key does not exist', async () => {
      const found = await repository.findExistingByDeduplicationKey('nonexistent:999')
      expect(found).toBeNull()
    })
  })
})
