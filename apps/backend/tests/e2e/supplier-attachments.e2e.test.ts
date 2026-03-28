/**
 * E2E Tests: Supplier Attachments Endpoints
 *
 * Tests the supplier attachment endpoints:
 * - POST /api/v1/suppliers/:id/attachments - Upload attachment
 * - GET /api/v1/suppliers/:id/attachments - List attachments
 * - GET /api/v1/suppliers/:id/attachments/:aid - Download attachment
 * - DELETE /api/v1/suppliers/:id/attachments/:aid - Delete attachment
 *
 * NOTE: E2E tests ONLY cover success scenarios (happy path).
 * Error scenarios (404, 401, validation errors, etc.)
 * are covered by unit and integration tests.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import {
  cleanSpecificTables,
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
import {
  type AuthenticatedTestUser,
  createTestUserWithPermissions,
  TEST_PERMISSIONS,
} from '../helpers/auth.helper'

describe('Supplier Attachments E2E', () => {
  let app: ReturnType<typeof createTestApp>
  let db: TestDatabase

  let testUser: AuthenticatedTestUser
  let testSupplierId: number

  beforeAll(async () => {
    db = await setupTestDb()
    app = createTestApp()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables(['supplier_attachments', 'supplier_extra_contacts', 'suppliers'])
    clearPermissionCache()

    testUser = await createTestUserWithPermissions(db, [
      TEST_PERMISSIONS.SUPPLIERS.VIEW,
      TEST_PERMISSIONS.SUPPLIERS.CREATE,
      TEST_PERMISSIONS.SUPPLIERS.DELETE,
    ])

    // Create a fresh test supplier for each test
    const result = await db
      .insert(schema.suppliers)
      .values({
        razaoSocial: `Test Supplier ${Date.now()}`,
        nomeFantasia: 'Test Supplier',
        status: 'Ativo',
      })
      .returning({ id: schema.suppliers.id })

    testSupplierId = result[0]!.id
  })

  // ==========================================================================
  // SUCCESS SCENARIOS ONLY
  // ==========================================================================

  describe('POST /api/v1/suppliers/:id/attachments', () => {
    it('should upload an attachment successfully', async () => {
      // Arrange
      const supplierId = testSupplierId

      const formData = new FormData()
      formData.append('file', createTestFile('PDF content here', 'document.pdf', 'application/pdf'))
      formData.append('description', 'Test document')

      // Act
      const response = await testPostFormData(
        app,
        `/api/v1/suppliers/${supplierId}/attachments`,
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
            supplierId: number
            filename: string
            originalFilename: string
            contentType: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBeDefined()
      expect(data.data.supplierId).toBe(supplierId)
      expect(data.data.originalFilename).toBe('document.pdf')
      expect(data.data.contentType).toBe('application/pdf')
    })
  })

  describe('GET /api/v1/suppliers/:id/attachments', () => {
    it('should list attachments for a supplier', async () => {
      // Arrange - Create user, supplier, and upload an attachment
      const supplierId = testSupplierId

      // Upload an attachment first
      const formData = new FormData()
      formData.append('file', createTestFile('Test content', 'test.txt', 'text/plain'))
      await testPostFormData(app, `/api/v1/suppliers/${supplierId}/attachments`, formData, {
        headers: getAuthHeaders(testUser.token),
      })

      // Act
      const response = await testGet(app, `/api/v1/suppliers/${supplierId}/attachments`, {
        headers: getAuthHeaders(testUser.token),
      })

      const data =
        await getJsonResponse<
          SuccessResponse<{
            attachments: Array<{
              id: number
              supplierId: number
              filename: string
              originalFilename: string
            }>
            total: number
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(Array.isArray(data.data.attachments)).toBe(true)
      expect(data.data.attachments.length).toBeGreaterThanOrEqual(1)
      expect(data.data.attachments[0]!.supplierId).toBe(supplierId)
    })
  })

  describe('GET /api/v1/suppliers/:id/attachments/:aid', () => {
    it('should download an attachment', async () => {
      // Arrange - Create user, supplier, and upload an attachment
      const supplierId = testSupplierId

      const fileContent = 'Test file content for download'
      const formData = new FormData()
      formData.append('file', createTestFile(fileContent, 'download-test.txt', 'text/plain'))

      const uploadResponse = await testPostFormData(
        app,
        `/api/v1/suppliers/${supplierId}/attachments`,
        formData,
        { headers: getAuthHeaders(testUser.token) }
      )
      const uploadData = await getJsonResponse<SuccessResponse<{ id: number }>>(uploadResponse)
      const attachmentId = uploadData.data.id

      // Act
      const response = await testGet(
        app,
        `/api/v1/suppliers/${supplierId}/attachments/${attachmentId}`,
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

  describe('DELETE /api/v1/suppliers/:id/attachments/:aid', () => {
    it('should delete an attachment successfully', async () => {
      // Arrange - Create user, supplier, and upload an attachment
      const supplierId = testSupplierId

      const formData = new FormData()
      formData.append('file', createTestFile('Delete me', 'to-delete.txt', 'text/plain'))

      const uploadResponse = await testPostFormData(
        app,
        `/api/v1/suppliers/${supplierId}/attachments`,
        formData,
        { headers: getAuthHeaders(testUser.token) }
      )
      const uploadData = await getJsonResponse<SuccessResponse<{ id: number }>>(uploadResponse)
      const attachmentId = uploadData.data.id

      // Act
      const response = await testDelete(
        app,
        `/api/v1/suppliers/${supplierId}/attachments/${attachmentId}`,
        { headers: getAuthHeaders(testUser.token) }
      )

      const data = await getJsonResponse<{ success: boolean; message: string }>(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.message).toBe('Attachment deleted successfully')

      // Verify attachment is deleted by listing (should be empty or not include it)
      const listResponse = await testGet(app, `/api/v1/suppliers/${supplierId}/attachments`, {
        headers: getAuthHeaders(testUser.token),
      })
      const listData =
        await getJsonResponse<
          SuccessResponse<{ attachments: Array<{ id: number }>; total: number }>
        >(listResponse)

      const stillExists = listData.data.attachments.some((a) => a.id === attachmentId)
      expect(stillExists).toBe(false)
    })
  })
})
