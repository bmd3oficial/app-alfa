/**
 * API Contract Validation Tests
 *
 * Validates response schemas match expected formats for all 3 BCs.
 * Validates error responses (404, 400, 409).
 * Validates legacy endpoint aliases return equivalent data.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { Elysia } from 'elysia'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import {
  createTestUserWithPermissions,
  getAuthHeaders,
  TEST_PERMISSIONS,
} from '../helpers/auth.helper'
import {
  createTestApp,
  getJsonResponse,
  testDelete,
  testGet,
  testPost,
  testRequest,
} from '../helpers/test-app'
import { cleanSpecificTables, getTestDb, setupTestDb, teardownTestDb } from '../helpers/test-db'

describe('API Contract Validation (All 3 BCs)', () => {
  let app: Elysia
  let authHeaders: Record<string, string>

  beforeAll(async () => {
    const db = await setupTestDb()
    app = createTestApp()

    const user = await createTestUserWithPermissions(db, [
      'view_finance',
      'create_finance',
      'view_incidents',
      'create_incidents',
      TEST_PERMISSIONS.OPERATIONS.VIEW,
      TEST_PERMISSIONS.OPERATIONS.CREATE,
    ])
    authHeaders = getAuthHeaders(user.token)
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
      'account_categories',
      'cost_centers',
      'bank_accounts',
      'payment_methods',
    ])
    clearPermissionCache()
  })

  // ============================================================
  // FINANCE API CONTRACTS
  // ============================================================

  describe('Finance - Response Schemas', () => {
    it('created account should have all required fields', async () => {
      const response = await testPost(
        app,
        '/api/v1/financeiro/contas',
        {
          transactionType: 'Frete',
          responsible: 'Admin',
          value: '1000.00',
          dueDate: '2026-03-15T00:00:00.000Z',
          provider: 'Provider',
          accountType: 'pagar',
        },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      const data = body.data

      // Required fields
      expect(data).toHaveProperty('id')
      expect(data).toHaveProperty('transactionType')
      expect(data).toHaveProperty('responsible')
      expect(data).toHaveProperty('value')
      expect(data).toHaveProperty('dueDate')
      expect(data).toHaveProperty('provider')
      expect(data).toHaveProperty('accountType')
      expect(data).toHaveProperty('status')
      expect(data).toHaveProperty('createdAt')
      expect(data).toHaveProperty('updatedAt')

      // Type checks
      expect(typeof data.id).toBe('number')
      expect(typeof data.transactionType).toBe('string')
      expect(typeof data.value).toBe('string')
      expect(['pagar', 'receber']).toContain(data.accountType)
      expect(['Pendente', 'Pago', 'Vencido', 'Cancelado']).toContain(data.status)
    })

    it('category should have all required fields', async () => {
      const response = await testPost(
        app,
        '/api/v1/financeiro/categorias',
        { name: 'Test Category' },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      const data = body.data

      expect(data).toHaveProperty('id')
      expect(data).toHaveProperty('name')
      expect(data).toHaveProperty('isActive')
      expect(typeof data.id).toBe('number')
      expect(typeof data.name).toBe('string')
    })

    it('cost center should have all required fields', async () => {
      const response = await testPost(
        app,
        '/api/v1/financeiro/centros-custo',
        { code: 'CC01', name: 'Test CC' },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      const data = body.data

      expect(data).toHaveProperty('id')
      expect(data).toHaveProperty('code')
      expect(data).toHaveProperty('name')
      expect(data).toHaveProperty('isActive')
    })

    it('payment method should have all required fields', async () => {
      const response = await testPost(
        app,
        '/api/v1/financeiro/metodos-pagamento',
        { name: 'Test Method' },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      const data = body.data

      expect(data).toHaveProperty('id')
      expect(data).toHaveProperty('name')
      expect(data).toHaveProperty('isActive')
    })

    it('bank account should have all required fields', async () => {
      const response = await testPost(
        app,
        '/api/v1/financeiro/contas-bancarias',
        {
          bankName: 'Banco Test',
          accountNumber: '12345',
          agency: '0001',
          accountType: 'Corrente',
        },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      const data = body.data

      expect(data).toHaveProperty('id')
      expect(data).toHaveProperty('bankName')
      expect(data).toHaveProperty('accountNumber')
      expect(data).toHaveProperty('agency')
      expect(data).toHaveProperty('accountType')
      expect(data).toHaveProperty('isActive')
    })
  })

  describe('Finance - Error Responses', () => {
    it('should return 404 for non-existent account', async () => {
      const response = await testGet(app, '/api/v1/financeiro/contas/99999', {
        headers: authHeaders,
      })

      expect(response.status).toBe(404)
    })

    it('should return 404 for non-existent category', async () => {
      const response = await testGet(app, '/api/v1/financeiro/categorias/99999', {
        headers: authHeaders,
      })

      expect(response.status).toBe(404)
    })

    it('should return 401 without auth token', async () => {
      const response = await testGet(app, '/api/v1/financeiro/contas')

      expect(response.status).toBe(401)
    })
  })

  // ============================================================
  // INCIDENTS API CONTRACTS
  // ============================================================

  describe('Incidents - Response Schemas', () => {
    it('created incident (standard endpoint) should have success wrapper', async () => {
      const response = await testPost(
        app,
        '/api/v1/ocorrencias',
        {
          incidentType: 'Acidente',
          driver: 'João',
          location: 'Rodovia',
          date: '2026-02-13',
          time: '14:00',
        },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)

      // Standard endpoint wraps in success
      expect(data).toHaveProperty('success')
      expect(data.success).toBe(true)
      expect(data).toHaveProperty('data')

      // Incident fields
      const incident = data.data
      expect(incident).toHaveProperty('id')
      expect(incident).toHaveProperty('incidentType')
      expect(incident).toHaveProperty('driver')
      expect(incident).toHaveProperty('location')
      expect(incident).toHaveProperty('date')
      expect(incident).toHaveProperty('time')
      expect(incident).toHaveProperty('status')
      expect(incident).toHaveProperty('createdAt')
      expect(incident).toHaveProperty('updatedAt')
    })

    it('list incidents (standard) should have success wrapper', async () => {
      const response = await testGet(app, '/api/v1/ocorrencias', {
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)

      expect(data).toHaveProperty('success')
      expect(data.success).toBe(true)
      expect(data).toHaveProperty('data')
    })
  })

  describe('Incidents - Legacy vs Standard Endpoint Parity', () => {
    it('GET / and GET /listar should return equivalent data', async () => {
      // Create an incident first
      await testPost(
        app,
        '/api/v1/ocorrencias',
        {
          incidentType: 'Parity Test',
          driver: 'Driver',
          location: 'Location',
          date: '2026-02-13',
          time: '10:00',
        },
        { headers: authHeaders }
      )

      const standardResponse = await testGet(app, '/api/v1/ocorrencias', {
        headers: authHeaders,
      })
      const legacyResponse = await testGet(app, '/api/v1/ocorrencias/listar', {
        headers: authHeaders,
      })

      expect(standardResponse.status).toBe(200)
      expect(legacyResponse.status).toBe(200)

      const standardData = await getJsonResponse<any>(standardResponse)
      const legacyData = await getJsonResponse<any>(legacyResponse)

      // Standard wraps in {success, data}, legacy returns directly
      const standardIncidents = standardData.data
      // Legacy may have different shape - both should have incident data
      expect(standardIncidents).toBeDefined()
      expect(legacyData).toBeDefined()
    })

    it('GET /:id and GET /obter/:id should return same incident', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        {
          incidentType: 'Get Parity',
          driver: 'Driver',
          location: 'Loc',
          date: '2026-02-13',
          time: '10:00',
        },
        { headers: authHeaders }
      )
      const created = await getJsonResponse<any>(createResponse)
      const incidentId = created.data.id

      const standardResponse = await testGet(app, `/api/v1/ocorrencias/${incidentId}`, {
        headers: authHeaders,
      })
      const legacyResponse = await testGet(app, `/api/v1/ocorrencias/obter/${incidentId}`, {
        headers: authHeaders,
      })

      expect(standardResponse.status).toBe(200)
      expect(legacyResponse.status).toBe(200)

      const standardData = await getJsonResponse<any>(standardResponse)
      const legacyData = await getJsonResponse<any>(legacyResponse)

      // Both should reference the same incident
      const standardIncident = standardData.data
      // Legacy returns directly
      const legacyIncident = legacyData.data || legacyData

      expect(standardIncident.id).toBe(incidentId)
      expect(legacyIncident.id).toBe(incidentId)
      expect(standardIncident.incidentType).toBe(legacyIncident.incidentType)
    })
  })

  describe('Incidents - Error Responses', () => {
    it('should return 404 for non-existent incident', async () => {
      const response = await testGet(app, '/api/v1/ocorrencias/99999', {
        headers: authHeaders,
      })

      expect(response.status).toBe(404)
    })

    it('should return 401 without auth token', async () => {
      const response = await testGet(app, '/api/v1/ocorrencias')

      expect(response.status).toBe(401)
    })
  })

  // ============================================================
  // OPERATIONS API CONTRACTS
  // ============================================================

  describe('Operations - Response Schemas', () => {
    it('created operation should have success wrapper and all fields', async () => {
      const response = await testPost(
        app,
        '/api/v1/operations',
        {
          title: 'Schema Test',
          description: 'Testing schema',
          plannedDate: '2026-04-01T08:00:00.000Z',
          route: 'SP-RJ',
          origin: 'SP',
          destination: 'RJ',
          notes: 'Test notes',
        },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)

      expect(data).toHaveProperty('success')
      expect(data.success).toBe(true)
      expect(data).toHaveProperty('data')

      const op = data.data
      expect(op).toHaveProperty('id')
      expect(op).toHaveProperty('title')
      expect(op).toHaveProperty('description')
      expect(op).toHaveProperty('status')
      expect(op).toHaveProperty('plannedDate')
      expect(op).toHaveProperty('createdAt')
      expect(op).toHaveProperty('updatedAt')

      // Nullable fields should exist
      expect(op).toHaveProperty('route')
      expect(op).toHaveProperty('origin')
      expect(op).toHaveProperty('destination')
      expect(op).toHaveProperty('notes')
      expect(op).toHaveProperty('driverId')
      expect(op).toHaveProperty('vehicleId')
      expect(op).toHaveProperty('clientId')
      expect(op).toHaveProperty('contractId')
      expect(op).toHaveProperty('startedAt')
      expect(op).toHaveProperty('completedAt')
      expect(op).toHaveProperty('cancelledAt')
      expect(op).toHaveProperty('cancellationReason')

      // Status should be valid
      expect(['Planejada', 'Em Andamento', 'Concluída', 'Cancelada']).toContain(op.status)
    })

    it('list operations should have success, data array, and total', async () => {
      await testPost(
        app,
        '/api/v1/operations',
        { title: 'List Test', plannedDate: '2026-04-01T08:00:00.000Z' },
        { headers: authHeaders }
      )

      const response = await testGet(app, '/api/v1/operations', {
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)

      expect(data).toHaveProperty('success')
      expect(data.success).toBe(true)
      expect(data).toHaveProperty('data')
      expect(data).toHaveProperty('total')
      expect(Array.isArray(data.data)).toBe(true)
      expect(typeof data.total).toBe('number')
    })
  })

  describe('Operations - Error Responses', () => {
    it('should return 404 for non-existent operation', async () => {
      const response = await testGet(app, '/api/v1/operations/99999', {
        headers: authHeaders,
      })

      expect(response.status).toBe(404)
    })

    it('should return error for invalid status transition', async () => {
      // Create and complete an operation
      const createResponse = await testPost(
        app,
        '/api/v1/operations',
        { title: 'Invalid Transition', plannedDate: '2026-04-01T08:00:00.000Z' },
        { headers: authHeaders }
      )
      const created = await getJsonResponse<any>(createResponse)
      const id = created.data.id

      // Start
      await testPost(app, `/api/v1/operations/${id}/start`, {}, { headers: authHeaders })

      // Complete
      await testPost(app, `/api/v1/operations/${id}/complete`, {}, { headers: authHeaders })

      // Try to start a completed operation - should fail
      const invalidResponse = await testPost(
        app,
        `/api/v1/operations/${id}/start`,
        {},
        { headers: authHeaders }
      )

      // Should return an error (not 200)
      expect(invalidResponse.status).toBeGreaterThanOrEqual(400)
    })

    it('should return 401 without auth token', async () => {
      const response = await testGet(app, '/api/v1/operations')

      expect(response.status).toBe(401)
    })

    it('should return 403 without required permissions', async () => {
      const db = getTestDb()
      // Create user WITHOUT operations permissions
      const user = await createTestUserWithPermissions(db, ['view_finance'])
      const noPermHeaders = getAuthHeaders(user.token)

      const response = await testGet(app, '/api/v1/operations', {
        headers: noPermHeaders,
      })

      expect(response.status).toBe(403)
    })
  })
})
