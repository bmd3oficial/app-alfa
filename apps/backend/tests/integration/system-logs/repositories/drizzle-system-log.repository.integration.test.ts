/**
 * Integration Tests: DrizzleSystemLogRepository
 *
 * Tests the DrizzleSystemLogRepository against a real PostgreSQL database.
 * Covers all CRUD operations including filters, distinct queries, delete, and cleanup.
 *
 * These tests require a running PostgreSQL database.
 * Set TEST_DATABASE_URL or DATABASE_URL environment variable.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it, setDefaultTimeout } from 'bun:test'

// Increase timeout for hooks/tests when running alongside other test files
setDefaultTimeout(15_000)

import type { CreateSystemLogInput } from '@/system-logs/domain/system-log.entity'
import { DrizzleSystemLogRepository } from '@/system-logs/infra/repositories/drizzle-system-log.repository'
import {
  cleanSpecificTables,
  schema,
  setupTestDb,
  type TestDatabase,
  teardownTestDb,
} from '../../../helpers/test-db'

describe('DrizzleSystemLogRepository (Integration)', () => {
  let db: TestDatabase
  let repository: DrizzleSystemLogRepository
  let testUserId: string

  beforeAll(async () => {
    db = await setupTestDb()
    repository = new DrizzleSystemLogRepository(db)
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables(['system_logs'])

    // Recreate test user for each test (cleanTables deletes all data)
    const userId = crypto.randomUUID()
    await db.insert(schema.users).values({
      id: userId,
      name: 'System Log Test User',
      email: `syslog-test-${Date.now()}@example.com`,
      emailVerified: true,
      status: 'Ativo',
    })
    testUserId = userId
  })

  /**
   * Helper to create a system log entry.
   */
  async function createLog(overrides: Partial<CreateSystemLogInput> = {}) {
    return repository.create({
      userId: overrides.userId ?? testUserId,
      action: overrides.action ?? 'test_action',
      module: overrides.module ?? 'test_module',
      description: overrides.description,
      ipAddress: overrides.ipAddress,
      userAgent: overrides.userAgent,
      entityType: overrides.entityType,
      entityId: overrides.entityId,
      oldValues: overrides.oldValues,
      newValues: overrides.newValues,
    })
  }

  // ==========================================================================
  // create
  // ==========================================================================
  describe('create', () => {
    it('should create a system log with required fields', async () => {
      const log = await createLog({
        action: 'user.login',
        module: 'auth',
      })

      expect(log.id).toBeDefined()
      expect(log.userId).toBe(testUserId)
      expect(log.action).toBe('user.login')
      expect(log.module).toBe('auth')
      expect(log.createdAt).toBeInstanceOf(Date)
    })

    it('should create a system log with all fields', async () => {
      const log = await createLog({
        action: 'contract.update',
        module: 'contracts',
        description: 'Updated contract status',
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0',
        entityType: 'contract',
        entityId: 42,
        oldValues: { status: 'active' },
        newValues: { status: 'expired' },
      })

      expect(log.description).toBe('Updated contract status')
      expect(log.ipAddress).toBe('192.168.1.100')
      expect(log.userAgent).toBe('Mozilla/5.0')
      expect(log.entityType).toBe('contract')
      expect(log.entityId).toBe(42)
      expect(log.oldValues).toEqual({ status: 'active' })
      expect(log.newValues).toEqual({ status: 'expired' })
    })
  })

  // ==========================================================================
  // findById
  // ==========================================================================
  describe('findById', () => {
    it('should return log when it exists', async () => {
      const created = await createLog({ action: 'find_test' })

      const found = await repository.findById(created.id)

      expect(found).not.toBeNull()
      expect(found!.id).toBe(created.id)
      expect(found!.action).toBe('find_test')
    })

    it('should return null for non-existent ID', async () => {
      const found = await repository.findById(999999)

      expect(found).toBeNull()
    })
  })

  // ==========================================================================
  // findAll
  // ==========================================================================
  describe('findAll', () => {
    it('should return paginated logs ordered by createdAt desc', async () => {
      await createLog({ action: 'first' })
      await createLog({ action: 'second' })
      await createLog({ action: 'third' })

      const result = await repository.findAll({ limit: 10, offset: 0 })

      expect(result.logs).toHaveLength(3)
      expect(result.total).toBe(3)
      // Most recent first
      expect(result.logs[0].action).toBe('third')
    })

    it('should respect limit and offset', async () => {
      for (let i = 0; i < 5; i++) {
        await createLog({ action: `action_${i}` })
      }

      const result = await repository.findAll({ limit: 2, offset: 2 })

      expect(result.logs).toHaveLength(2)
      expect(result.total).toBe(5)
    })

    it('should filter by userId', async () => {
      await createLog({ action: 'by_user' })

      const result = await repository.findAll({ userId: testUserId })

      expect(result.logs.length).toBeGreaterThan(0)
      expect(result.logs.every((l) => l.userId === testUserId)).toBe(true)
    })

    it('should filter by action', async () => {
      await createLog({ action: 'specific_action' })
      await createLog({ action: 'other_action' })

      const result = await repository.findAll({ action: 'specific_action' })

      expect(result.logs).toHaveLength(1)
      expect(result.logs[0].action).toBe('specific_action')
    })

    it('should filter by module', async () => {
      await createLog({ module: 'users' })
      await createLog({ module: 'contracts' })

      const result = await repository.findAll({ module: 'users' })

      expect(result.logs).toHaveLength(1)
      expect(result.logs[0].module).toBe('users')
    })

    it('should filter by date range', async () => {
      await createLog({ action: 'recent' })

      const from = new Date(Date.now() - 60000) // 1 minute ago
      const to = new Date(Date.now() + 60000) // 1 minute from now

      const result = await repository.findAll({ from, to })

      expect(result.logs.length).toBeGreaterThan(0)
    })

    it('should return empty when no logs match filters', async () => {
      await createLog({ module: 'existing' })

      const result = await repository.findAll({ module: 'nonexistent' })

      expect(result.logs).toHaveLength(0)
      expect(result.total).toBe(0)
    })
  })

  // ==========================================================================
  // count
  // ==========================================================================
  describe('count', () => {
    it('should count all logs without filters', async () => {
      await createLog()
      await createLog()
      await createLog()

      const count = await repository.count({})

      expect(count).toBe(3)
    })

    it('should count with filters', async () => {
      await createLog({ module: 'users' })
      await createLog({ module: 'users' })
      await createLog({ module: 'contracts' })

      const count = await repository.count({ module: 'users' })

      expect(count).toBe(2)
    })

    it('should return 0 when no logs match', async () => {
      const count = await repository.count({ module: 'nonexistent' })

      expect(count).toBe(0)
    })
  })

  // ==========================================================================
  // getModules
  // ==========================================================================
  describe('getModules', () => {
    it('should return distinct module names', async () => {
      await createLog({ module: 'users' })
      await createLog({ module: 'contracts' })
      await createLog({ module: 'users' }) // duplicate

      const modules = await repository.getModules()

      expect(modules).toContain('users')
      expect(modules).toContain('contracts')
      expect(modules).toHaveLength(2)
    })

    it('should return empty array when no logs exist', async () => {
      const modules = await repository.getModules()

      expect(modules).toEqual([])
    })
  })

  // ==========================================================================
  // getActions
  // ==========================================================================
  describe('getActions', () => {
    it('should return distinct action names', async () => {
      await createLog({ action: 'create' })
      await createLog({ action: 'update' })
      await createLog({ action: 'create' }) // duplicate

      const actions = await repository.getActions()

      expect(actions).toContain('create')
      expect(actions).toContain('update')
      expect(actions).toHaveLength(2)
    })

    it('should return empty array when no logs exist', async () => {
      const actions = await repository.getActions()

      expect(actions).toEqual([])
    })
  })

  // ==========================================================================
  // delete
  // ==========================================================================
  describe('delete', () => {
    it('should delete an existing log and return true', async () => {
      const log = await createLog()

      const result = await repository.delete(log.id)

      expect(result).toBe(true)

      // Verify it's deleted
      const found = await repository.findById(log.id)
      expect(found).toBeNull()
    })

    it('should return false for non-existent ID', async () => {
      const result = await repository.delete(999999)

      expect(result).toBe(false)
    })

    it('should not affect other logs', async () => {
      const log1 = await createLog({ action: 'keep' })
      const log2 = await createLog({ action: 'delete_me' })

      await repository.delete(log2.id)

      const remaining = await repository.findById(log1.id)
      expect(remaining).not.toBeNull()
      expect(remaining!.action).toBe('keep')
    })
  })

  // ==========================================================================
  // deleteOlderThan
  // ==========================================================================
  describe('deleteOlderThan', () => {
    it('should delete logs older than the given date', async () => {
      // Create logs (they'll have createdAt = now)
      await createLog({ action: 'recent1' })
      await createLog({ action: 'recent2' })

      // Try to delete logs older than 1 minute in the future (should delete all)
      const futureDate = new Date(Date.now() + 60000)
      const count = await repository.deleteOlderThan(futureDate)

      expect(count).toBe(2)

      // Verify they're deleted
      const remaining = await repository.findAll({})
      expect(remaining.total).toBe(0)
    })

    it('should return 0 when no logs are older than the date', async () => {
      await createLog({ action: 'recent' })

      // Delete logs older than yesterday (recent logs should survive)
      const pastDate = new Date(Date.now() - 86400000)
      const count = await repository.deleteOlderThan(pastDate)

      expect(count).toBe(0)

      // Verify the log still exists
      const remaining = await repository.findAll({})
      expect(remaining.total).toBe(1)
    })

    it('should return 0 when no logs exist', async () => {
      const count = await repository.deleteOlderThan(new Date())

      expect(count).toBe(0)
    })
  })
})
