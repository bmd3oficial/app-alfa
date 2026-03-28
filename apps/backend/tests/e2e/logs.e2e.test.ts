/**
 * E2E Tests: Logs Endpoints
 *
 * Tests the activity logs endpoints:
 * - GET /api/v1/logs - List all activity logs
 * - GET /api/v1/logs/entity/:entity/:entityId - Get logs for specific entity
 *
 * NOTE: E2E tests ONLY cover success scenarios (happy path).
 * Error scenarios (401, validation errors, etc.)
 * are covered by unit and integration tests.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import {
  cleanSpecificTables,
  createTestApp,
  getAuthHeaders,
  getJsonResponse,
  type SuccessResponse,
  schema,
  setupTestDb,
  type TestDatabase,
  teardownTestDb,
  testGet,
} from '../helpers'
import { createTestUserWithPermissions } from '../helpers/auth.helper'

describe('Logs E2E', () => {
  let app: ReturnType<typeof createTestApp>
  let db: TestDatabase
  let authHeaders: Record<string, string>

  beforeAll(async () => {
    db = await setupTestDb()
    app = createTestApp()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables(['activity_logs'])
    clearPermissionCache()

    const user = await createTestUserWithPermissions(db, ['view_logs'])
    authHeaders = getAuthHeaders(user.token)
  })

  /**
   * Helper to create test activity logs in the database.
   */
  async function createTestLogs(count: number, entity: string = 'user'): Promise<void> {
    for (let i = 0; i < count; i++) {
      await db.insert(schema.activityLogs).values({
        eventId: crypto.randomUUID(),
        action: `test.action.${i}`,
        entity: entity,
        entityId: `entity-${i}`,
        details: { test: true, index: i },
        occurredOn: new Date(),
      })
    }
  }

  // ==========================================================================
  // SUCCESS SCENARIOS ONLY
  // ==========================================================================

  describe('GET /api/v1/logs', () => {
    it('should list activity logs with pagination', async () => {
      // Create some test logs
      await createTestLogs(5)

      // Act
      const response = await testGet(app, '/api/v1/logs?limit=10&offset=0', {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<
            Array<{
              id: number
              eventId: string
              action: string
              entity: string
              entityId: string | null
              details: unknown
              createdAt: string
            }>
          >
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(Array.isArray(data.data)).toBe(true)
      expect(data.data.length).toBe(5)
    })
  })

  describe('GET /api/v1/logs/entity/:entity/:entityId', () => {
    it('should return logs for specific entity type and ID', async () => {
      // Create logs with specific entityId
      const testEntityId = 'test-entity-123'
      await db.insert(schema.activityLogs).values({
        eventId: crypto.randomUUID(),
        action: 'test.specific.action',
        entity: 'user',
        entityId: testEntityId,
        details: { test: true },
        occurredOn: new Date(),
      })

      // Create logs with different entityId (should not be returned)
      await db.insert(schema.activityLogs).values({
        eventId: crypto.randomUUID(),
        action: 'test.other.action',
        entity: 'user',
        entityId: 'other-entity-456',
        details: { test: true },
        occurredOn: new Date(),
      })

      // Act - Get only logs for specific entity type and ID
      const response = await testGet(app, `/api/v1/logs/entity/user/${testEntityId}`, {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<
            Array<{
              id: number
              entity: string
              entityId: string | null
              action: string
            }>
          >
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(Array.isArray(data.data)).toBe(true)
      expect(data.data.length).toBeGreaterThanOrEqual(1)
      expect(data.data.every((log) => log.entity === 'user' && log.entityId === testEntityId)).toBe(
        true
      )
    })
  })
})
