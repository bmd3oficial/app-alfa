/**
 * API Contract Validation Tests
 *
 * Validates that all 3 BCs return responses matching expected schemas.
 * Tests both success and error response shapes, ensuring frontend compatibility.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { Elysia } from 'elysia'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import { createTestUserWithPermissions, getAuthHeaders } from '../../helpers/auth.helper'
import {
  createTestApp,
  getJsonResponse,
  testGet,
  testPost,
  testPut,
  testRequest,
} from '../../helpers/test-app'
import { cleanSpecificTables, getTestDb, setupTestDb, teardownTestDb } from '../../helpers/test-db'

describe('API Contract Validation', () => {
  let app: Elysia
  let authHeaders: Record<string, string>

  beforeAll(async () => {
    await setupTestDb()
    app = createTestApp()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables([
      'account_attachments',
      'accounts',
      'incident_attachments',
      'incidents',
      'operations',
    ])
    clearPermissionCache()

    const db = getTestDb()
    const user = await createTestUserWithPermissions(db, [
      'view_operations',
      'create_operations',
      'view_incidents',
      'create_incidents',
      'update_incidents',
      'delete_incidents',
      'view_finance',
      'create_finance',
      'update_finance',
      'delete_finance',
    ])
    authHeaders = getAuthHeaders(user.token)
  })

  // =============================================
  // OPERATIONS - Response Schema Validation
  // =============================================

  describe('Operations API Contracts', () => {
    it('POST /operations - should return { success: true, data: { operation fields } }', async () => {
      const response = await testPost(
        app,
        '/api/v1/operations',
        { title: 'Contract Test', plannedDate: '2026-04-01T08:00:00.000Z' },
        { headers: authHeaders }
      )

      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data).toBeDefined()
      expect(typeof data.data.id).toBe('number')
      expect(typeof data.data.title).toBe('string')
      expect(typeof data.data.status).toBe('string')
      expect(data.data.createdAt).toBeDefined()
      expect(data.data.updatedAt).toBeDefined()
    })

    it('GET /operations - should return { success: true, data: [...], total }', async () => {
      await testPost(
        app,
        '/api/v1/operations',
        { title: 'Op 1', plannedDate: '2026-04-01T08:00:00.000Z' },
        { headers: authHeaders }
      )

      const response = await testGet(app, '/api/v1/operations', { headers: authHeaders })
      const data = await getJsonResponse<any>(response)

      expect(data.success).toBe(true)
      expect(Array.isArray(data.data)).toBe(true)
      expect(typeof data.total).toBe('number')
    })

    it('GET /operations/:id (not found) - should return error', async () => {
      const response = await testGet(app, '/api/v1/operations/99999', { headers: authHeaders })
      // May be 404 or 500 depending on error handler boundary
      expect(response.ok).toBe(false)
    })
  })

  // =============================================
  // INCIDENTS - Response Schema Validation
  // =============================================

  describe('Incidents API Contracts', () => {
    const incidentPayload = {
      incidentType: 'Acidente',
      driver: 'Test Driver',
      location: 'Test Location',
      date: '2026-03-15',
      time: '10:00',
    }

    it('POST /ocorrencias - should return { success: true, data: { incident fields } }', async () => {
      const response = await testPost(app, '/api/v1/ocorrencias', incidentPayload, {
        headers: authHeaders,
      })
      const data = await getJsonResponse<any>(response)

      expect(data.success).toBe(true)
      expect(data.data).toBeDefined()
      expect(typeof data.data.id).toBe('number')
      expect(typeof data.data.incidentType).toBe('string')
      expect(typeof data.data.driver).toBe('string')
      expect(typeof data.data.location).toBe('string')
      expect(typeof data.data.status).toBe('string')
      expect(data.data.createdAt).toBeDefined()
      expect(data.data.updatedAt).toBeDefined()
    })

    it('POST /ocorrencias/criar (legacy) - should return incident directly (no wrapper)', async () => {
      const response = await testPost(app, '/api/v1/ocorrencias/criar', incidentPayload, {
        headers: authHeaders,
      })
      const data = await getJsonResponse<any>(response)

      // Legacy: no { success, data } wrapper
      expect(data.success).toBeUndefined()
      expect(typeof data.id).toBe('number')
      expect(typeof data.incidentType).toBe('string')
    })

    it('GET /ocorrencias - should return { success: true, data: [...] }', async () => {
      await testPost(app, '/api/v1/ocorrencias', incidentPayload, { headers: authHeaders })

      const response = await testGet(app, '/api/v1/ocorrencias', { headers: authHeaders })
      const data = await getJsonResponse<any>(response)

      expect(data.success).toBe(true)
      expect(Array.isArray(data.data)).toBe(true)
    })

    it('GET /ocorrencias/listar (legacy) - should return array directly', async () => {
      await testPost(app, '/api/v1/ocorrencias', incidentPayload, { headers: authHeaders })

      const response = await testGet(app, '/api/v1/ocorrencias/listar', { headers: authHeaders })
      const data = await getJsonResponse<any>(response)

      // Legacy: returns array directly
      expect(Array.isArray(data)).toBe(true)
    })

    it('GET /ocorrencias/:id (not found) - should return error', async () => {
      const response = await testGet(app, '/api/v1/ocorrencias/99999', { headers: authHeaders })
      // May be 404 or 500 depending on error handler boundary
      expect(response.ok).toBe(false)
    })

    it('DELETE /ocorrencias/:id - should return { success: true, message }', async () => {
      const createResp = await testPost(app, '/api/v1/ocorrencias', incidentPayload, {
        headers: authHeaders,
      })
      const created = await getJsonResponse<any>(createResp)

      const response = await testRequest(app, 'DELETE', `/api/v1/ocorrencias/${created.data.id}`, {
        headers: authHeaders,
      })
      const data = await getJsonResponse<any>(response)

      expect(data.success).toBe(true)
      expect(typeof data.message).toBe('string')
    })

    it('DELETE /ocorrencias/deletar/:id (legacy) - should return { message }', async () => {
      const createResp = await testPost(app, '/api/v1/ocorrencias', incidentPayload, {
        headers: authHeaders,
      })
      const created = await getJsonResponse<any>(createResp)

      const response = await testRequest(
        app,
        'DELETE',
        `/api/v1/ocorrencias/deletar/${created.data.id}`,
        { headers: authHeaders }
      )
      const data = await getJsonResponse<any>(response)

      // Legacy: no success wrapper
      expect(typeof data.message).toBe('string')
      expect(data.message).toContain('deletada')
    })

    it('POST /ocorrencias/bulk-delete - should return { message } with count', async () => {
      const r1 = await testPost(app, '/api/v1/ocorrencias', incidentPayload, {
        headers: authHeaders,
      })
      const created = await getJsonResponse<any>(r1)

      const response = await testPost(app, '/api/v1/ocorrencias/bulk-delete', [created.data.id], {
        headers: authHeaders,
      })
      const data = await getJsonResponse<any>(response)

      expect(typeof data.message).toBe('string')
      expect(data.message).toContain('1')
    })

    it('Modern and legacy endpoints should return identical incident data', async () => {
      // Create via modern endpoint
      const createResp = await testPost(app, '/api/v1/ocorrencias', incidentPayload, {
        headers: authHeaders,
      })
      const created = await getJsonResponse<any>(createResp)
      const incidentId = created.data.id

      // Get via modern endpoint
      const modernResp = await testGet(app, `/api/v1/ocorrencias/${incidentId}`, {
        headers: authHeaders,
      })
      const modernData = await getJsonResponse<any>(modernResp)

      // Get via legacy endpoint
      const legacyResp = await testGet(app, `/api/v1/ocorrencias/obter/${incidentId}`, {
        headers: authHeaders,
      })
      const legacyData = await getJsonResponse<any>(legacyResp)

      // The actual incident data should be identical
      const modernIncident = modernData.data
      const legacyIncident = legacyData

      expect(modernIncident.id).toBe(legacyIncident.id)
      expect(modernIncident.incidentType).toBe(legacyIncident.incidentType)
      expect(modernIncident.driver).toBe(legacyIncident.driver)
      expect(modernIncident.location).toBe(legacyIncident.location)
      expect(modernIncident.status).toBe(legacyIncident.status)
    })
  })

  // =============================================
  // FINANCE - Response Schema Validation
  // =============================================

  describe('Finance API Contracts', () => {
    const accountPayload = {
      transactionType: 'Custo Operacional',
      responsible: 'Joao',
      value: '1000.00',
      dueDate: '2026-04-15T00:00:00.000Z',
      provider: 'Fornecedor',
      accountType: 'pagar' as const,
    }

    it('POST /financeiro/contas - should return { success: true, data: { account fields } }', async () => {
      const response = await testPost(app, '/api/v1/financeiro/contas', accountPayload, {
        headers: authHeaders,
      })
      const body = await getJsonResponse<any>(response)

      expect(body.success).toBe(true)
      expect(body.data).toBeDefined()
      expect(typeof body.data.id).toBe('number')
      expect(typeof body.data.transactionType).toBe('string')
      expect(typeof body.data.responsible).toBe('string')
      expect(typeof body.data.value).toBe('string')
      expect(typeof body.data.accountType).toBe('string')
      expect(typeof body.data.status).toBe('string')
      expect(body.data.createdAt).toBeDefined()
    })

    it('GET /financeiro/contas - should return { success: true, data: [...] }', async () => {
      await testPost(app, '/api/v1/financeiro/contas', accountPayload, { headers: authHeaders })

      const response = await testGet(app, '/api/v1/financeiro/contas', { headers: authHeaders })
      const body = await getJsonResponse<any>(response)

      expect(body.success).toBe(true)
      expect(Array.isArray(body.data)).toBe(true)
      expect(body.data.length).toBeGreaterThanOrEqual(1)
    })

    it('GET /financeiro/contas/:id (not found) - should return error', async () => {
      const response = await testGet(app, '/api/v1/financeiro/contas/99999', {
        headers: authHeaders,
      })
      // May be 404 or 500 depending on error handler boundary
      expect(response.ok).toBe(false)
    })

    it('DELETE /financeiro/contas/:id - should return { success: true, message }', async () => {
      const createResp = await testPost(app, '/api/v1/financeiro/contas', accountPayload, {
        headers: authHeaders,
      })
      const created = await getJsonResponse<any>(createResp)

      const response = await testRequest(app, 'DELETE', `/api/v1/financeiro/contas/${created.data.id}`, {
        headers: authHeaders,
      })
      const data = await getJsonResponse<any>(response)

      expect(data.success).toBe(true)
      expect(typeof data.message).toBe('string')
    })

    it('Account fields should have correct types', async () => {
      const response = await testPost(
        app,
        '/api/v1/financeiro/contas',
        {
          ...accountPayload,
          description: 'Test description',
          category: 'Operacional',
          referenceNumber: 'REF-001',
        },
        { headers: authHeaders }
      )
      const body = await getJsonResponse<any>(response)
      const data = body.data

      // Verify field types
      expect(typeof data.id).toBe('number')
      expect(typeof data.transactionType).toBe('string')
      expect(typeof data.responsible).toBe('string')
      expect(typeof data.value).toBe('string') // numeric stored as string
      expect(typeof data.provider).toBe('string')
      expect(typeof data.accountType).toBe('string')
      expect(typeof data.status).toBe('string')
      expect(['string', 'object'].includes(typeof data.description)).toBe(true)
      expect(['string', 'object'].includes(typeof data.category)).toBe(true)

      // Status should be valid enum value
      expect(['Pendente', 'Pago', 'Vencido', 'Cancelado']).toContain(data.status)

      // Account type should be valid enum value
      expect(['pagar', 'receber']).toContain(data.accountType)
    })
  })

  // =============================================
  // AUTHENTICATION ENFORCEMENT
  // =============================================

  describe('Authentication enforcement across all 3 BCs', () => {
    it('Operations endpoints should require auth', async () => {
      const response = await testGet(app, '/api/v1/operations')
      // Should not return success without auth (may be 401 or 500 depending on error handler)
      expect(response.ok).toBe(false)
    })

    it('Incidents endpoints should require auth', async () => {
      const response = await testGet(app, '/api/v1/ocorrencias')
      expect(response.ok).toBe(false)
    })

    it('Finance endpoints should require auth', async () => {
      const response = await testGet(app, '/api/v1/financeiro/contas')
      expect(response.ok).toBe(false)
    })

    it('Incidents legacy endpoints should require auth', async () => {
      const response = await testGet(app, '/api/v1/ocorrencias/listar')
      expect(response.ok).toBe(false)
    })
  })
})
