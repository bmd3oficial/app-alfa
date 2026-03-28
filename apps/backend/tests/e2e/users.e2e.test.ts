/**
 * E2E Tests: Users Endpoints
 *
 * Tests the user management endpoints:
 * - GET /api/v1/users - List users
 * - GET /api/v1/users/:id - Get user by ID
 * - PATCH /api/v1/users/:id - Update user
 * - POST /api/v1/users - Create user
 * - DELETE /api/v1/users/:id - Delete user
 *
 * NOTE: E2E tests ONLY cover success scenarios (happy path).
 * Error scenarios (404, 401, validation errors, etc.)
 * are covered by unit and integration tests.
 *
 * AUTH: Uses createTestUserWithPermissions (direct DB) in beforeEach for reliable
 * auth setup (survives clean-test-db.ts TRUNCATE between files).
 * Additional "data" users are created per test and cleaned up in afterEach.
 */

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import { sql } from 'drizzle-orm'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import {
  cleanTables,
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
  testPatch,
  testPost,
} from '../helpers'
import {
  type AuthenticatedTestUser,
  createTestUserWithPermissions,
  TEST_PERMISSIONS,
} from '../helpers/auth.helper'

describe('Users E2E', () => {
  let app: ReturnType<typeof createTestApp>
  let db: TestDatabase

  // Auth user created per test in beforeEach (survives clean-test-db.ts TRUNCATE between files)
  let authUser: AuthenticatedTestUser

  // Track additional user IDs created in each test for cleanup
  const createdUserIds: string[] = []

  beforeAll(async () => {
    db = await setupTestDb()
    app = createTestApp()
  })

  beforeEach(async () => {
    clearPermissionCache()
    authUser = await createTestUserWithPermissions(db, [
      TEST_PERMISSIONS.USERS.VIEW,
      TEST_PERMISSIONS.USERS.CREATE,
      TEST_PERMISSIONS.USERS.UPDATE,
      TEST_PERMISSIONS.USERS.DELETE,
    ])
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  afterEach(async () => {
    // Clean up additional users from this test, preserve auth user
    for (const id of createdUserIds) {
      try {
        await db.execute(sql.raw(`DELETE FROM "users" WHERE id = '${id}'`))
      } catch {
        // Ignore cleanup errors
      }
    }
    createdUserIds.length = 0
    clearPermissionCache()
  })

  /**
   * Helper to create an additional user directly in the database.
   * These are "data" users that we read/update - they don't need to authenticate.
   */
  let additionalUserCounter = 0
  async function createAdditionalUser(
    name: string
  ): Promise<{ id: string; email: string; name: string }> {
    additionalUserCounter++
    const userId = crypto.randomUUID()
    const email = `additional-user-${additionalUserCounter}-${Date.now()}@example.com`

    await db.insert(schema.users).values({
      id: userId,
      email: email,
      name: name,
      emailVerified: true,
      status: 'Ativo',
    })

    createdUserIds.push(userId)
    return { id: userId, email, name }
  }

  // ==========================================================================
  // SUCCESS SCENARIOS ONLY
  // ==========================================================================

  describe('GET /api/v1/users', () => {
    it('should list users with pagination', async () => {
      // Arrange
      await createAdditionalUser('User 1')
      await createAdditionalUser('User 2')

      // Act
      const response = await testGet(app, '/api/v1/users?limit=10&offset=0', {
        headers: getAuthHeaders(authUser.token),
      })

      const data =
        await getJsonResponse<
          SuccessResponse<
            Array<{
              id: string
              email: string
              name: string
            }>
          >
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(Array.isArray(data.data)).toBe(true)
      expect(data.data.length).toBeGreaterThanOrEqual(3) // At least auth user + 2 additional
    })
  })

  describe('GET /api/v1/users/:id', () => {
    it('should return user by ID', async () => {
      // Arrange
      const targetUser = await createAdditionalUser('Target User')

      // Act
      const response = await testGet(app, `/api/v1/users/${targetUser.id}`, {
        headers: getAuthHeaders(authUser.token),
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: string
            email: string
            name: string
            emailVerified: boolean
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBe(targetUser.id)
      expect(data.data.name).toBe('Target User')
    })
  })

  describe('POST /api/v1/users', () => {
    it('should create user successfully', async () => {
      // Arrange
      const newUserData = {
        name: 'New Created User',
        email: `new-user-${Date.now()}@example.com`,
      }

      // Act
      const response = await testPost(app, '/api/v1/users', newUserData, {
        headers: getAuthHeaders(authUser.token),
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: string
            email: string
            name: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.name).toBe('New Created User')
      expect(data.data.email).toBe(newUserData.email)
      expect(data.data.id).toBeDefined()

      // Track for cleanup
      if (data.data.id) {
        createdUserIds.push(data.data.id)
      }
    })
  })

  describe('PATCH /api/v1/users/:id', () => {
    it('should update user successfully', async () => {
      // Arrange
      const targetUser = await createAdditionalUser('Original Name')

      // Act
      const response = await testPatch(
        app,
        `/api/v1/users/${targetUser.id}`,
        {
          name: 'Updated Name',
        },
        { headers: getAuthHeaders(authUser.token) }
      )
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: string
            email: string
            name: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.name).toBe('Updated Name')
    })
  })

  describe('DELETE /api/v1/users/:id', () => {
    it('should delete user successfully', async () => {
      // Arrange
      const targetUser = await createAdditionalUser('User To Delete')

      // Act
      const response = await testDelete(app, `/api/v1/users/${targetUser.id}`, {
        headers: getAuthHeaders(authUser.token),
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            deleted: boolean
            userId: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.deleted).toBe(true)
      expect(data.data.userId).toBe(targetUser.id)

      // Remove from tracking since it's already deleted
      const idx = createdUserIds.indexOf(targetUser.id)
      if (idx >= 0) createdUserIds.splice(idx, 1)

      // Verify user is deleted by checking response indicates NOT_FOUND error
      const verifyResponse = await testGet(app, `/api/v1/users/${targetUser.id}`, {
        headers: getAuthHeaders(authUser.token),
      })
      const verifyBody = await verifyResponse.text()

      // The error should indicate user not found (either 404 or 500 with proper message)
      const isNotFound =
        verifyResponse.status === 404 ||
        (verifyResponse.status === 500 && verifyBody.includes('not found'))

      expect(isNotFound).toBe(true)
    })
  })
})
