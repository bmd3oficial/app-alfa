/**
 * E2E Tests: System Logs Endpoints
 *
 * Tests the system logs endpoints:
 * - GET /api/v1/system/logs - List system logs with filters
 * - GET /api/v1/system/logs/count - Count system logs
 * - GET /api/v1/system/logs/modules - List unique modules
 * - GET /api/v1/system/logs/actions - List unique actions
 * - GET /api/v1/system/logs/:id - Get system log by ID
 * - DELETE /api/v1/system/logs/:id - Delete system log by ID
 * - DELETE /api/v1/system/logs/cleanup - Cleanup old system logs
 *
 * NOTE: E2E tests ONLY cover success scenarios (happy path).
 * Error scenarios (404, 401, validation errors, etc.)
 * are covered by unit and integration tests.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it, setDefaultTimeout } from 'bun:test'
import { eq } from 'drizzle-orm'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import {
  createTestApp,
  getAuthHeaders,
  getJsonResponse,
  type SuccessResponse,
  schema,
  setupTestDb,
  type TestDatabase,
  teardownTestDb,
  testDelete,
  testGet,
} from '../helpers'
import type { AuthenticatedTestUser } from '../helpers/auth.helper'

// Increase timeout for all hooks and tests
setDefaultTimeout(60_000)

/**
 * Retry helper for setup operations that might fail due to concurrent DB access.
 */
async function retry<T>(fn: () => Promise<T>, attempts = 5, delayMs = 2000): Promise<T> {
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn()
    } catch (error) {
      if (i === attempts - 1) throw error
      await new Promise((resolve) => setTimeout(resolve, delayMs * (i + 1)))
    }
  }
  throw new Error('Retry exhausted')
}

/**
 * Create a test user with permissions using upsert-safe operations.
 * Unlike createTestUserWithPermissions from auth.helper, this handles
 * pre-existing permissions (from other test processes or previous runs)
 * by using ON CONFLICT DO NOTHING for permissions.
 */
async function createSafeTestUser(
  db: TestDatabase,
  permissionCodes: string[]
): Promise<AuthenticatedTestUser> {
  const userId = crypto.randomUUID()
  const email = `syslog-e2e-${Date.now()}-${Math.random().toString(36).slice(2)}@test.com`
  const password = 'TestPassword123!'

  // Hash password
  const hashedPassword = await Bun.password.hash(password, {
    algorithm: 'bcrypt',
    cost: 4,
  })

  // 1. Create user
  await db.insert(schema.users).values({
    id: userId,
    email,
    name: 'System Logs E2E User',
    emailVerified: true,
    status: 'Ativo',
  })

  // 2. Create auth account
  await db.insert(schema.authAccounts).values({
    id: crypto.randomUUID(),
    accountId: userId,
    providerId: 'credential',
    userId,
    password: hashedPassword,
  })

  // 3. Create session
  const sessionId = crypto.randomUUID()
  const token = crypto.randomUUID()
  await db.insert(schema.sessions).values({
    id: sessionId,
    token,
    userId,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    ipAddress: '127.0.0.1',
    userAgent: 'test-agent',
  })

  // 4. Ensure permissions exist (upsert-safe: get or create)
  const permissionIds: number[] = []
  for (const code of permissionCodes) {
    // Try to find existing permission
    const existing = await db
      .select({ id: schema.permissions.id })
      .from(schema.permissions)
      .where(eq(schema.permissions.code, code))
      .limit(1)

    if (existing.length > 0) {
      permissionIds.push(existing[0]!.id)
    } else {
      try {
        const result = await db
          .insert(schema.permissions)
          .values({
            code,
            name: code.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
            module: code.split('_')[1] ?? 'general',
          })
          .returning({ id: schema.permissions.id })
        permissionIds.push(result[0]!.id)
      } catch {
        // Race condition: another process created it between our check and insert
        const found = await db
          .select({ id: schema.permissions.id })
          .from(schema.permissions)
          .where(eq(schema.permissions.code, code))
          .limit(1)
        if (found.length > 0) {
          permissionIds.push(found[0]!.id)
        }
      }
    }
  }

  // 5. Create permission group (unique name per user)
  const groupResult = await db
    .insert(schema.permissionGroups)
    .values({
      name: `syslog-e2e-group-${userId.slice(0, 8)}`,
      description: 'Auto-created for system logs E2E tests',
      active: true,
    })
    .returning({ id: schema.permissionGroups.id })

  const groupId = groupResult[0]!.id

  // 6. Link permissions to group
  for (const permId of permissionIds) {
    try {
      await db.insert(schema.permissionGroupPermissions).values({
        permissionGroupId: groupId,
        permissionId: permId,
      })
    } catch {
      // Ignore duplicate entries
    }
  }

  // 7. Assign group to user
  await db.insert(schema.userPermissionGroups).values({
    userId,
    permissionGroupId: groupId,
  })

  return {
    id: userId,
    email,
    name: 'System Logs E2E User',
    password,
    token,
    sessionId,
  }
}

describe('System Logs E2E', () => {
  let app: ReturnType<typeof createTestApp>
  let db: TestDatabase
  let testUser: AuthenticatedTestUser

  beforeAll(async () => {
    db = await setupTestDb()
    app = createTestApp()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    clearPermissionCache()
    testUser = await createSafeTestUser(db, ['view_logs', 'delete_logs'])
  })

  /**
   * Helper to insert a system log record directly into the database.
   * Uses unique values per call to avoid conflicts between tests.
   */
  async function insertSystemLog(overrides?: {
    action?: string
    module?: string
    description?: string
    entityType?: string
    entityId?: number
    createdAt?: Date
  }): Promise<number> {
    const result = await db
      .insert(schema.systemLogs)
      .values({
        userId: testUser.id,
        action: overrides?.action ?? 'test_action',
        module: overrides?.module ?? 'test_module',
        description: overrides?.description ?? 'Test log entry',
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
        entityType: overrides?.entityType ?? 'test_entity',
        entityId: overrides?.entityId ?? 1,
        oldValues: { key: 'old' },
        newValues: { key: 'new' },
        createdAt: overrides?.createdAt ?? new Date(),
      })
      .returning({ id: schema.systemLogs.id })

    return result[0]!.id
  }

  // ==========================================================================
  // SUCCESS SCENARIOS ONLY
  // ==========================================================================

  describe('GET /api/v1/system/logs', () => {
    it('should list system logs with pagination', async () => {
      // Arrange
      const ts = Date.now()
      await insertSystemLog({ action: `list_create_${ts}`, module: `list_users_${ts}` })
      await insertSystemLog({ action: `list_update_${ts}`, module: `list_clients_${ts}` })
      await insertSystemLog({ action: `list_delete_${ts}`, module: `list_users_${ts}` })

      // Act
      const response = await testGet(app, '/api/v1/system/logs?limit=50&offset=0', {
        headers: getAuthHeaders(testUser.token),
      })

      const data = await getJsonResponse<
        SuccessResponse<
          Array<{
            id: number
            userId: string
            action: string
            module: string
          }>
        > & { total: number }
      >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(Array.isArray(data.data)).toBe(true)
      expect(data.data.length).toBeGreaterThanOrEqual(3)
      expect(data.total).toBeGreaterThanOrEqual(3)
    })

    it('should filter system logs by module', async () => {
      // Arrange
      const uniqueModule = `filter_module_${Date.now()}`
      await insertSystemLog({ action: 'create', module: uniqueModule })
      await insertSystemLog({ action: 'update', module: uniqueModule })
      await insertSystemLog({ action: 'delete', module: 'other_module' })

      // Act
      const response = await testGet(app, `/api/v1/system/logs?module=${uniqueModule}`, {
        headers: getAuthHeaders(testUser.token),
      })

      const data = await getJsonResponse<
        SuccessResponse<
          Array<{
            id: number
            module: string
          }>
        > & { total: number }
      >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.length).toBe(2)
      for (const log of data.data) {
        expect(log.module).toBe(uniqueModule)
      }
    })
  })

  describe('GET /api/v1/system/logs/count', () => {
    it('should count system logs', async () => {
      // Act - count all logs
      const response = await testGet(app, '/api/v1/system/logs/count', {
        headers: getAuthHeaders(testUser.token),
      })

      const data = await getJsonResponse<SuccessResponse<{ count: number }>>(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.count).toBeGreaterThanOrEqual(0)
    })

    it('should count system logs with module filter', async () => {
      // Arrange
      const uniqueModule = `count_module_${Date.now()}`
      await insertSystemLog({ module: uniqueModule })
      await insertSystemLog({ module: uniqueModule })
      await insertSystemLog({ module: 'other_count_module' })

      // Act
      const response = await testGet(app, `/api/v1/system/logs/count?module=${uniqueModule}`, {
        headers: getAuthHeaders(testUser.token),
      })

      const data = await getJsonResponse<SuccessResponse<{ count: number }>>(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.count).toBe(2)
    })
  })

  describe('GET /api/v1/system/logs/modules', () => {
    it('should list unique modules', async () => {
      // Arrange
      const ts = Date.now()
      await insertSystemLog({ module: `mod_a_${ts}` })
      await insertSystemLog({ module: `mod_b_${ts}` })
      await insertSystemLog({ module: `mod_a_${ts}` }) // duplicate

      // Act
      const response = await testGet(app, '/api/v1/system/logs/modules', {
        headers: getAuthHeaders(testUser.token),
      })

      const data = await getJsonResponse<SuccessResponse<string[]>>(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(Array.isArray(data.data)).toBe(true)
      expect(data.data).toContain(`mod_a_${ts}`)
      expect(data.data).toContain(`mod_b_${ts}`)
    })
  })

  describe('GET /api/v1/system/logs/actions', () => {
    it('should list unique actions', async () => {
      // Arrange
      const ts = Date.now()
      await insertSystemLog({ action: `act_create_${ts}` })
      await insertSystemLog({ action: `act_update_${ts}` })
      await insertSystemLog({ action: `act_create_${ts}` }) // duplicate

      // Act
      const response = await testGet(app, '/api/v1/system/logs/actions', {
        headers: getAuthHeaders(testUser.token),
      })

      const data = await getJsonResponse<SuccessResponse<string[]>>(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(Array.isArray(data.data)).toBe(true)
      expect(data.data).toContain(`act_create_${ts}`)
      expect(data.data).toContain(`act_update_${ts}`)
    })
  })

  describe('GET /api/v1/system/logs/:id', () => {
    it('should get a system log by ID', async () => {
      // Arrange
      const logId = await insertSystemLog({
        action: 'get_by_id_action',
        module: 'get_by_id_module',
        description: 'Get by ID test entry',
        entityType: 'user',
        entityId: 42,
      })

      // Act
      const response = await testGet(app, `/api/v1/system/logs/${logId}`, {
        headers: getAuthHeaders(testUser.token),
      })

      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: number
            userId: string
            action: string
            module: string
            description: string
            entityType: string
            entityId: number
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBe(logId)
      expect(data.data.userId).toBe(testUser.id)
      expect(data.data.action).toBe('get_by_id_action')
      expect(data.data.module).toBe('get_by_id_module')
      expect(data.data.description).toBe('Get by ID test entry')
      expect(data.data.entityType).toBe('user')
      expect(data.data.entityId).toBe(42)
    })
  })

  describe('DELETE /api/v1/system/logs/:id', () => {
    it('should delete a system log by ID', async () => {
      // Arrange
      const logId = await insertSystemLog({
        action: 'to_delete',
        module: 'delete_test',
      })

      // Act
      const response = await testDelete(app, `/api/v1/system/logs/${logId}`, {
        headers: getAuthHeaders(testUser.token),
      })

      const data =
        await getJsonResponse<SuccessResponse<{ deleted: boolean; id: number }>>(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.deleted).toBe(true)
      expect(data.data.id).toBe(logId)
    })
  })

  describe('DELETE /api/v1/system/logs/cleanup', () => {
    it('should cleanup old system logs', async () => {
      // Arrange - insert an old log (60 days ago)
      const oldDate = new Date()
      oldDate.setDate(oldDate.getDate() - 60)
      await insertSystemLog({ createdAt: oldDate, module: 'cleanup_old' })

      // Insert a recent log
      await insertSystemLog({ module: 'cleanup_recent' })

      // Act - cleanup logs older than 30 days
      const response = await testDelete(app, '/api/v1/system/logs/cleanup?days_to_keep=30', {
        headers: getAuthHeaders(testUser.token),
      })

      const data =
        await getJsonResponse<SuccessResponse<{ deletedCount: number; olderThan: string }>>(
          response
        )

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.deletedCount).toBeGreaterThanOrEqual(1)
    })
  })
})
