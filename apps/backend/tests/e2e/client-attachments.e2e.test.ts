/**
 * E2E Tests: Client Attachments Endpoints
 *
 * Tests the client attachment endpoints:
 * - POST /api/v1/clients/:id/attachments - Upload attachment
 * - GET /api/v1/clients/:id/attachments - List attachments
 * - GET /api/v1/clients/:id/attachments/:aid - Download attachment
 * - DELETE /api/v1/clients/:id/attachments/:aid - Delete attachment
 *
 * NOTE: E2E tests ONLY cover success scenarios (happy path).
 * Error scenarios (404, 401, validation errors, etc.)
 * are covered by unit and integration tests.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import { eq } from 'drizzle-orm'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import {
  createTestApp,
  createTestFile,
  getAuthHeaders,
  getJsonResponse,
  type SuccessResponse,
  schema,
  setupTestDb,
  type TestDatabase,
  teardownTestDb,
  testDelete,
  testGet,
  testPostFormData,
} from '../helpers'
import type { AuthenticatedTestUser } from '../helpers/auth.helper'

/**
 * Create a test user with permissions using upsert-safe operations.
 * Handles pre-existing permissions from other test processes by
 * checking before insert.
 */
async function createSafeTestUser(
  db: TestDatabase,
  permissionCodes: string[]
): Promise<AuthenticatedTestUser> {
  const userId = crypto.randomUUID()
  const email = `client-attach-e2e-${Date.now()}-${Math.random().toString(36).slice(2)}@test.com`
  const password = 'TestPassword123!'

  const hashedPassword = await Bun.password.hash(password, {
    algorithm: 'bcrypt',
    cost: 4,
  })

  // 1. Create user
  await db.insert(schema.users).values({
    id: userId,
    email,
    name: 'Client Attachments E2E User',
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

  // 5. Create permission group (unique name per user to avoid conflicts)
  const groupResult = await db
    .insert(schema.permissionGroups)
    .values({
      name: `client-attach-e2e-group-${userId.slice(0, 8)}-${Date.now()}`,
      description: 'Auto-created for client attachments E2E tests',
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
    name: 'Client Attachments E2E User',
    password,
    token,
    sessionId,
  }
}

describe('Client Attachments E2E', () => {
  let app: ReturnType<typeof createTestApp>
  let db: TestDatabase

  let testUser: AuthenticatedTestUser
  let testClientId: number

  beforeAll(async () => {
    db = await setupTestDb()
    app = createTestApp()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    clearPermissionCache()

    // Create a fresh auth user each test with unique IDs.
    // No TRUNCATE needed: each user has unique UUID, email, and session token.
    // This survives cross-file TRUNCATE CASCADE because it's recreated every time.
    testUser = await createSafeTestUser(db, ['view_clients', 'create_clients', 'delete_clients'])

    // Create a fresh test client with unique data.
    // Each client gets a unique serial ID, so no interference with previous tests.
    const result = await db
      .insert(schema.clients)
      .values({
        razaoSocial: `Test Client ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        status: 'Ativo',
      })
      .returning({ id: schema.clients.id })

    testClientId = result[0]!.id
  })

  // ==========================================================================
  // SUCCESS SCENARIOS ONLY
  // ==========================================================================

  describe('POST /api/v1/clients/:id/attachments', () => {
    it('should upload an attachment successfully', async () => {
      // Arrange
      const clientId = testClientId

      const formData = new FormData()
      formData.append('file', createTestFile('PDF content here', 'document.pdf', 'application/pdf'))
      formData.append('description', 'Test document')

      // Act
      const response = await testPostFormData(
        app,
        `/api/v1/clients/${clientId}/attachments`,
        formData,
        { headers: getAuthHeaders(testUser.token) }
      )

      // Debug
      if (response.status !== 200) {
        console.log('Upload status:', response.status)
        console.log('Upload body:', await response.clone().text())
      }

      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: number
            clientId: number
            filename: string
            originalFilename: string
            contentType: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBeDefined()
      expect(data.data.clientId).toBe(clientId)
      expect(data.data.originalFilename).toBe('document.pdf')
      expect(data.data.contentType).toBe('application/pdf')
    })
  })

  describe('GET /api/v1/clients/:id/attachments', () => {
    it('should list attachments for a client', async () => {
      // Arrange - Create user, client, and upload an attachment
      const clientId = testClientId

      // Upload an attachment first
      const formData = new FormData()
      formData.append('file', createTestFile('Test content', 'test.txt', 'text/plain'))
      await testPostFormData(app, `/api/v1/clients/${clientId}/attachments`, formData, {
        headers: getAuthHeaders(testUser.token),
      })

      // Act
      const response = await testGet(app, `/api/v1/clients/${clientId}/attachments`, {
        headers: getAuthHeaders(testUser.token),
      })

      const data =
        await getJsonResponse<
          SuccessResponse<
            Array<{
              id: number
              clientId: number
              filename: string
              originalFilename: string
            }>
          >
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(Array.isArray(data.data)).toBe(true)
      expect(data.data.length).toBeGreaterThanOrEqual(1)
      expect(data.data[0]!.clientId).toBe(clientId)
    })
  })

  describe('GET /api/v1/clients/:id/attachments/:aid', () => {
    it('should download an attachment', async () => {
      // Arrange - Create user, client, and upload an attachment
      const clientId = testClientId

      const fileContent = 'Test file content for download'
      const formData = new FormData()
      formData.append('file', createTestFile(fileContent, 'download-test.txt', 'text/plain'))

      const uploadResponse = await testPostFormData(
        app,
        `/api/v1/clients/${clientId}/attachments`,
        formData,
        { headers: getAuthHeaders(testUser.token) }
      )
      const uploadData = await getJsonResponse<SuccessResponse<{ id: number }>>(uploadResponse)
      const attachmentId = uploadData.data.id

      // Act
      const response = await testGet(
        app,
        `/api/v1/clients/${clientId}/attachments/${attachmentId}`,
        { headers: getAuthHeaders(testUser.token) }
      )

      // Assert
      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toContain('text/plain')
      expect(response.headers.get('Content-Disposition')).toContain('attachment')
      expect(response.headers.get('Content-Disposition')).toContain('download-test.txt')

      const body = await response.text()
      expect(body).toBe(fileContent)
    })
  })

  describe('DELETE /api/v1/clients/:id/attachments/:aid', () => {
    it('should delete an attachment successfully', async () => {
      // Arrange - Create user, client, and upload an attachment
      const clientId = testClientId

      const formData = new FormData()
      formData.append('file', createTestFile('Delete me', 'to-delete.txt', 'text/plain'))

      const uploadResponse = await testPostFormData(
        app,
        `/api/v1/clients/${clientId}/attachments`,
        formData,
        { headers: getAuthHeaders(testUser.token) }
      )
      const uploadData = await getJsonResponse<SuccessResponse<{ id: number }>>(uploadResponse)
      const attachmentId = uploadData.data.id

      // Act
      const response = await testDelete(
        app,
        `/api/v1/clients/${clientId}/attachments/${attachmentId}`,
        { headers: getAuthHeaders(testUser.token) }
      )

      const data = await getJsonResponse<{ success: boolean; message: string }>(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.message).toBe('Attachment deleted successfully')

      // Verify attachment is deleted by listing (should be empty or not include it)
      const listResponse = await testGet(app, `/api/v1/clients/${clientId}/attachments`, {
        headers: getAuthHeaders(testUser.token),
      })
      const listData = await getJsonResponse<SuccessResponse<Array<{ id: number }>>>(listResponse)

      const stillExists = listData.data.some((a) => a.id === attachmentId)
      expect(stillExists).toBe(false)
    })
  })
})
