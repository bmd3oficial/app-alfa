/**
 * E2E Tests: Authentication Endpoints
 *
 * Tests the authentication flow endpoints:
 * - POST /api/v1/auth/register - User registration
 * - POST /api/v1/auth/login - User login
 * - GET /api/v1/auth/me - Get current user profile
 * - POST /api/v1/auth/logout - User logout
 *
 * NOTE: E2E tests ONLY cover success scenarios (happy path).
 * Error scenarios (invalid credentials, validation errors, etc.)
 * are covered by unit and integration tests.
 *
 * IMPORTANT: Auth E2E tests use the actual API endpoints (register, login)
 * because BetterAuth has its own password hashing that's incompatible with direct DB insertion.
 *
 * RATE LIMITING NOTE: The auth controller has rate limiting (3 registrations/hour).
 * To avoid hitting limits, tests that need authentication share a single registered user.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import {
  cleanSpecificTables,
  cleanTables,
  createTestApp,
  getAuthHeaders,
  getJsonResponse,
  type SuccessResponse,
  setupTestDb,
  type TestDatabase,
  teardownTestDb,
  testGet,
  testPost,
} from '../helpers'

describe('Auth E2E', () => {
  let app: ReturnType<typeof createTestApp>
  let db: TestDatabase

  // Shared credentials for tests that need authentication
  // This avoids hitting rate limits by reusing a single registration
  const sharedCredentials = {
    email: `shared-auth-test-${Date.now()}@example.com`,
    password: 'TestPassword123!',
    name: 'Shared Auth User',
  }
  let sharedToken: string | null = null

  beforeAll(async () => {
    db = await setupTestDb()
    app = createTestApp()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  // NOTE: We don't use beforeEach/cleanTables for auth tests because:
  // 1. Rate limiting persists in memory across tests
  // 2. We need to share the registered user across tests

  // ==========================================================================
  // SUCCESS SCENARIOS ONLY
  // ==========================================================================

  describe('POST /api/v1/auth/register', () => {
    it('should register a new user successfully', async () => {
      // Arrange - Use shared credentials
      const userData = {
        ...sharedCredentials,
      }

      // Act
      const response = await testPost(app, '/api/v1/auth/register', userData)
      const data =
        await getJsonResponse<
          SuccessResponse<{
            user: { id: string; email: string; name: string }
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.user.email).toBe(userData.email)
      expect(data.data.user.name).toBe('Shared Auth User')
      expect(data.data.user.id).toBeDefined()
    })
  })

  describe('POST /api/v1/auth/login', () => {
    it('should login user and return token', async () => {
      // Arrange - Use the user registered in the previous test

      // Act - Login with the registered credentials
      const response = await testPost(app, '/api/v1/auth/login', {
        email: sharedCredentials.email,
        password: sharedCredentials.password,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            user: { id: string; email: string }
            token: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.token).toBeDefined()
      expect(data.data.user.email).toBe(sharedCredentials.email)

      // Store token for subsequent tests
      sharedToken = data.data.token
    })
  })

  describe('GET /api/v1/auth/me', () => {
    it('should return current user profile with permissions', async () => {
      // Arrange - Use the token from login test
      expect(sharedToken).toBeDefined()

      // Act - Get profile with token
      const response = await testGet(app, '/api/v1/auth/me', {
        headers: getAuthHeaders(sharedToken!),
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: string
            email: string
            name: string
            permissionGroups: Array<{ id: number; name: string }>
            permissions: string[]
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.email).toBe(sharedCredentials.email)
      expect(data.data.name).toBe('Shared Auth User')
      expect(data.data.permissionGroups).toBeDefined()
      expect(data.data.permissions).toBeDefined()
    })
  })

  describe('POST /api/v1/auth/logout', () => {
    it('should logout user successfully', async () => {
      // Arrange - Use the token from login test
      expect(sharedToken).toBeDefined()

      // Act
      const response = await testPost(
        app,
        '/api/v1/auth/logout',
        {},
        { headers: getAuthHeaders(sharedToken!) }
      )
      const data = await getJsonResponse<{
        success: boolean
        message: string
      }>(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.message).toBe('Logged out successfully')
    })
  })
})
