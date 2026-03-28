/**
 * Integration Tests: DrizzleUserRepository
 *
 * Tests the DrizzleUserRepository against a real PostgreSQL database.
 * Covers all CRUD operations and transactional methods.
 *
 * NOTE: This test does NOT clean the users table globally to avoid
 * breaking concurrent test files that depend on user rows.
 * Instead, each test creates users with unique emails and cleans up
 * after itself by deleting only the users it created.
 */

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'bun:test'
import type { CreateUserInput, UpdateUserInput } from '@/enterprise/identity/domain/user.repository'
import { DrizzleUserRepository } from '@/enterprise/identity/infrastructure/repositories/drizzle-user.repository'
import { setupTestDb, type TestDatabase, teardownTestDb } from '../../helpers/test-db'

// Generate unique email for each test to avoid collisions across concurrent files
let emailCounter = 0
function uniqueEmail(prefix: string): string {
  emailCounter++
  return `${prefix}-${emailCounter}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@userrepo-test.com`
}

describe('DrizzleUserRepository (Integration)', () => {
  let db: TestDatabase
  let repository: DrizzleUserRepository
  // Track user IDs created in each test for cleanup
  const createdUserIds: string[] = []

  beforeAll(async () => {
    db = await setupTestDb()
    repository = new DrizzleUserRepository(db)
  })

  afterAll(async () => {
    // Final cleanup of any remaining test users
    if (createdUserIds.length > 0) {
      try {
        await repository.deleteByIds(createdUserIds)
      } catch {
        // Ignore errors during final cleanup
      }
    }
    await teardownTestDb()
  })

  afterEach(async () => {
    // Clean up users created during the test
    if (createdUserIds.length > 0) {
      try {
        await repository.deleteByIds([...createdUserIds])
      } catch {
        // Ignore cleanup errors (user may have been deleted by the test itself)
      }
      createdUserIds.length = 0
    }
  })

  // Helper to create and track a user
  async function createTrackedUser(input: CreateUserInput) {
    const user = await repository.create(input)
    createdUserIds.push(user.id)
    return user
  }

  // ==========================================================================
  // findById
  // ==========================================================================
  describe('findById', () => {
    it('should return user when user exists', async () => {
      const email = uniqueEmail('findbyid')
      const createdUser = await createTrackedUser({
        name: 'Test User',
        email,
      })

      const foundUser = await repository.findById(createdUser.id)

      expect(foundUser).not.toBeNull()
      expect(foundUser!.id).toBe(createdUser.id)
      expect(foundUser!.name).toBe('Test User')
      expect(foundUser!.email).toBe(email)
    })

    it('should return null for non-existent user ID', async () => {
      const foundUser = await repository.findById('non-existent-uuid')
      expect(foundUser).toBeNull()
    })
  })

  // ==========================================================================
  // findByEmail
  // ==========================================================================
  describe('findByEmail', () => {
    it('should return user when email exists', async () => {
      const email = uniqueEmail('findbyemail')
      await createTrackedUser({
        name: 'Email Test User',
        email,
      })

      const foundUser = await repository.findByEmail(email)

      expect(foundUser).not.toBeNull()
      expect(foundUser!.email).toBe(email)
    })

    it('should return null for non-existent email', async () => {
      const foundUser = await repository.findByEmail('non-existent-xyz@example.com')
      expect(foundUser).toBeNull()
    })
  })

  // ==========================================================================
  // findAll
  // ==========================================================================
  describe('findAll', () => {
    it('should return all users with pagination', async () => {
      // Get baseline count (other test files may have created users)
      const baseline = await repository.findAll({ limit: 1000, offset: 0 })
      const baselineCount = baseline.length

      // Arrange - add 3 more users
      await createTrackedUser({ name: 'User 1', email: uniqueEmail('findall-1') })
      await createTrackedUser({ name: 'User 2', email: uniqueEmail('findall-2') })
      await createTrackedUser({ name: 'User 3', email: uniqueEmail('findall-3') })

      // Act
      const users = await repository.findAll({ limit: 1000, offset: 0 })

      // Assert - should have at least 3 more than baseline
      expect(users.length).toBeGreaterThanOrEqual(baselineCount + 3)
    })

    it('should return array (may include users from concurrent tests)', async () => {
      const users = await repository.findAll()
      expect(Array.isArray(users)).toBe(true)
    })

    it('should respect limit parameter', async () => {
      await createTrackedUser({ name: 'User 1', email: uniqueEmail('limit-1') })
      await createTrackedUser({ name: 'User 2', email: uniqueEmail('limit-2') })
      await createTrackedUser({ name: 'User 3', email: uniqueEmail('limit-3') })

      const users = await repository.findAll({ limit: 2 })
      expect(users).toHaveLength(2)
    })

    it('should respect offset parameter', async () => {
      await createTrackedUser({ name: 'User 1', email: uniqueEmail('offset-1') })
      await createTrackedUser({ name: 'User 2', email: uniqueEmail('offset-2') })
      await createTrackedUser({ name: 'User 3', email: uniqueEmail('offset-3') })

      const all = await repository.findAll({ limit: 1000, offset: 0 })
      const withOffset = await repository.findAll({ limit: 1000, offset: 2 })

      expect(withOffset.length).toBe(all.length - 2)
    })
  })

  // ==========================================================================
  // create
  // ==========================================================================
  describe('create', () => {
    it('should create user with all fields', async () => {
      const email = uniqueEmail('new')
      const user = await createTrackedUser({
        name: 'New User',
        email,
        emailVerified: true,
        image: 'https://example.com/avatar.jpg',
      })

      expect(user.id).toBeDefined()
      expect(user.name).toBe('New User')
      expect(user.email).toBe(email)
      expect(user.emailVerified).toBe(true)
      expect(user.image).toBe('https://example.com/avatar.jpg')
      expect(user.createdAt).toBeInstanceOf(Date)
      expect(user.updatedAt).toBeInstanceOf(Date)
    })

    it('should create user with default values', async () => {
      const user = await createTrackedUser({
        name: 'Minimal User',
        email: uniqueEmail('minimal'),
      })

      expect(user.emailVerified).toBe(false)
      expect(user.image).toBeNull()
    })

    it('should create user with custom ID', async () => {
      const customId = `custom-uuid-${Date.now()}`
      const user = await createTrackedUser({
        id: customId,
        name: 'Custom ID User',
        email: uniqueEmail('custom-id'),
      })

      expect(user.id).toBe(customId)
    })

    it('should throw error when email already exists (constraint violation)', async () => {
      const email = uniqueEmail('duplicate')
      await createTrackedUser({
        name: 'First User',
        email,
      })

      const duplicateInput: CreateUserInput = {
        name: 'Second User',
        email,
      }

      await expect(repository.create(duplicateInput)).rejects.toThrow()
    })
  })

  // ==========================================================================
  // update
  // ==========================================================================
  describe('update', () => {
    it('should update user fields successfully', async () => {
      const originalEmail = uniqueEmail('original')
      const updatedEmail = uniqueEmail('updated')
      const user = await createTrackedUser({
        name: 'Original Name',
        email: originalEmail,
      })

      const updateInput: UpdateUserInput = {
        name: 'Updated Name',
        email: updatedEmail,
      }

      const updatedUser = await repository.update(user.id, updateInput)

      expect(updatedUser).not.toBeNull()
      expect(updatedUser!.name).toBe('Updated Name')
      expect(updatedUser!.email).toBe(updatedEmail)
    })

    it('should return null for non-existent user ID', async () => {
      const result = await repository.update('non-existent-id', { name: 'New Name' })
      expect(result).toBeNull()
    })

    it('should update only specified fields', async () => {
      const email = uniqueEmail('partial-update')
      const user = await createTrackedUser({
        name: 'Original Name',
        email,
        image: 'https://example.com/original.jpg',
      })

      const updatedUser = await repository.update(user.id, { name: 'New Name Only' })

      expect(updatedUser!.name).toBe('New Name Only')
      expect(updatedUser!.email).toBe(email) // unchanged
      expect(updatedUser!.image).toBe('https://example.com/original.jpg') // unchanged
    })
  })

  // ==========================================================================
  // delete
  // ==========================================================================
  describe('delete', () => {
    it('should delete user successfully', async () => {
      const user = await createTrackedUser({
        name: 'To Delete',
        email: uniqueEmail('delete'),
      })

      const result = await repository.delete(user.id)
      // Remove from tracking since we just deleted it
      const idx = createdUserIds.indexOf(user.id)
      if (idx >= 0) createdUserIds.splice(idx, 1)

      expect(result).toBe(true)
      const deletedUser = await repository.findById(user.id)
      expect(deletedUser).toBeNull()
    })

    it('should return false for non-existent user ID', async () => {
      const result = await repository.delete('non-existent-id')
      expect(result).toBe(false)
    })
  })

  // ==========================================================================
  // Transactional Methods (tx*)
  // ==========================================================================
  describe('txFindById', () => {
    it('should work within a transaction', async () => {
      const user = await createTrackedUser({
        name: 'Transaction Test User',
        email: uniqueEmail('tx-test'),
      })

      const result = await db.transaction(async (tx) => {
        return repository.txFindById(tx, user.id)
      })

      expect(result).not.toBeNull()
      expect(result!.id).toBe(user.id)
    })
  })

  describe('txUpdate - Rollback behavior', () => {
    it('should rollback changes when transaction fails', async () => {
      const user = await createTrackedUser({
        name: 'Rollback Test User',
        email: uniqueEmail('rollback-test'),
      })

      try {
        await db.transaction(async (tx) => {
          await repository.txUpdate(tx, user.id, { name: 'Should Not Persist' })
          throw new Error('Simulated transaction failure')
        })
      } catch {
        // Expected to throw
      }

      const unchangedUser = await repository.findById(user.id)
      expect(unchangedUser!.name).toBe('Rollback Test User')
    })
  })

  // ==========================================================================
  // Batch Operations
  // ==========================================================================
  describe('findByIds', () => {
    it('should return users for given ids', async () => {
      const user1 = await createTrackedUser({ name: 'User 1', email: uniqueEmail('batch1') })
      const user2 = await createTrackedUser({ name: 'User 2', email: uniqueEmail('batch2') })
      const user3 = await createTrackedUser({ name: 'User 3', email: uniqueEmail('batch3') })

      const result = await repository.findByIds([user1.id, user2.id])

      expect(result).toHaveLength(2)
      expect(result.map((u) => u.id)).toContain(user1.id)
      expect(result.map((u) => u.id)).toContain(user2.id)
      expect(result.map((u) => u.id)).not.toContain(user3.id)
    })

    it('should return empty array for empty ids', async () => {
      const result = await repository.findByIds([])
      expect(result).toEqual([])
    })

    it('should ignore non-existent ids', async () => {
      const user = await createTrackedUser({ name: 'Only User', email: uniqueEmail('only') })

      const result = await repository.findByIds([user.id, 'non-existent-id'])

      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(user.id)
    })
  })

  describe('deleteByIds', () => {
    it('should delete multiple users and return count', async () => {
      const user1 = await createTrackedUser({ name: 'Delete 1', email: uniqueEmail('del1') })
      const user2 = await createTrackedUser({ name: 'Delete 2', email: uniqueEmail('del2') })
      const user3 = await createTrackedUser({ name: 'Keep Me', email: uniqueEmail('keep') })

      const count = await repository.deleteByIds([user1.id, user2.id])

      expect(count).toBe(2)
      expect(await repository.findById(user1.id)).toBeNull()
      expect(await repository.findById(user2.id)).toBeNull()
      expect(await repository.findById(user3.id)).not.toBeNull()
    })

    it('should return 0 for empty ids array', async () => {
      const count = await repository.deleteByIds([])
      expect(count).toBe(0)
    })

    it('should return 0 for non-existent ids', async () => {
      const count = await repository.deleteByIds(['non-existent-1', 'non-existent-2'])
      expect(count).toBe(0)
    })
  })

  describe('txFindByIds (transactional)', () => {
    it('should work within a transaction', async () => {
      const user1 = await createTrackedUser({ name: 'Tx Batch 1', email: uniqueEmail('txbatch1') })
      const user2 = await createTrackedUser({ name: 'Tx Batch 2', email: uniqueEmail('txbatch2') })

      const result = await db.transaction(async (tx) => {
        return repository.txFindByIds(tx, [user1.id, user2.id])
      })

      expect(result).toHaveLength(2)
    })

    it('should return empty array for empty ids in transaction', async () => {
      const result = await db.transaction(async (tx) => {
        return repository.txFindByIds(tx, [])
      })

      expect(result).toEqual([])
    })
  })

  describe('txDeleteByIds (transactional)', () => {
    it('should rollback batch delete on transaction failure', async () => {
      const user1 = await createTrackedUser({
        name: 'Rollback Batch 1',
        email: uniqueEmail('rollbatch1'),
      })
      const user2 = await createTrackedUser({
        name: 'Rollback Batch 2',
        email: uniqueEmail('rollbatch2'),
      })

      try {
        await db.transaction(async (tx) => {
          await repository.txDeleteByIds(tx, [user1.id, user2.id])
          throw new Error('Force rollback')
        })
      } catch {
        // Expected to throw
      }

      expect(await repository.findById(user1.id)).not.toBeNull()
      expect(await repository.findById(user2.id)).not.toBeNull()
    })

    it('should delete within successful transaction', async () => {
      const user1 = await createTrackedUser({
        name: 'Commit Batch 1',
        email: uniqueEmail('commitbatch1'),
      })
      const user2 = await createTrackedUser({
        name: 'Commit Batch 2',
        email: uniqueEmail('commitbatch2'),
      })

      const count = await db.transaction(async (tx) => {
        return repository.txDeleteByIds(tx, [user1.id, user2.id])
      })

      expect(count).toBe(2)
      expect(await repository.findById(user1.id)).toBeNull()
      expect(await repository.findById(user2.id)).toBeNull()
    })
  })
})
