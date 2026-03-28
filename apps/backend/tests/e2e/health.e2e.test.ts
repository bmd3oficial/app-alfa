/**
 * E2E Tests: Health Check Endpoint
 *
 * Tests the /health endpoint for service health monitoring.
 *
 * NOTE: E2E tests ONLY cover success scenarios (happy path).
 * Error scenarios are covered by unit and integration tests.
 */

import { afterAll, beforeAll, describe, expect, it } from 'bun:test'
import { createTestApp, getJsonResponse, testGet } from '../helpers'

describe('Health Check E2E', () => {
  let app: ReturnType<typeof createTestApp>

  beforeAll(() => {
    app = createTestApp()
  })

  afterAll(() => {
    // No cleanup needed for stateless app
  })

  // ==========================================================================
  // SUCCESS SCENARIOS ONLY
  // ==========================================================================

  describe('GET /health', () => {
    it('should return health status ok', async () => {
      // Act
      const response = await testGet(app, '/health')
      const data = await getJsonResponse<{
        status: string
        timestamp: string
        services: { database: string; kurrentdb: string }
      }>(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.status).toBe('ok')
      expect(data.timestamp).toBeDefined()
      expect(data.services.database).toBe('up')
      expect(data.services.kurrentdb).toBe('up')
    })
  })
})
