import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { Elysia } from 'elysia'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import { createTestUserWithPermissions, getAuthHeaders } from '../../../helpers/auth.helper'
import {
  createTestApp,
  getJsonResponse,
  testGet,
  testPost,
  testPut,
  testRequest,
} from '../../../helpers/test-app'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../helpers/test-db'

describe('Incidents E2E (Success Paths)', () => {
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
      'incident_attachments',
      'incidents',
      'account_attachments',
      'accounts',
    ])
    clearPermissionCache()

    const db = getTestDb()
    const user = await createTestUserWithPermissions(db, [
      'view_incidents',
      'create_incidents',
      'update_incidents',
      'delete_incidents',
    ])
    authHeaders = getAuthHeaders(user.token)
  })

  // Helper to create a valid incident payload
  function createIncidentPayload(overrides: Record<string, unknown> = {}) {
    return {
      incidentType: 'Acidente',
      driver: 'Carlos Motorista',
      location: 'BR-101 km 42',
      cidade: 'Florianopolis',
      estado: 'SC',
      date: '2026-03-15',
      time: '14:30',
      status: 'Pendente',
      description: 'Colisao leve no acostamento',
      ...overrides,
    }
  }

  // =============================================
  // MODERN ENDPOINTS (wrapped responses)
  // =============================================

  describe('POST /api/v1/ocorrencias - Create Incident', () => {
    it('should create an incident successfully', async () => {
      const response = await testPost(app, '/api/v1/ocorrencias', createIncidentPayload(), {
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.id).toBeDefined()
      expect(data.data.incidentType).toBe('Acidente')
      expect(data.data.driver).toBe('Carlos Motorista')
      expect(data.data.status).toBe('Pendente')
    })

    it('should create an incident with a value', async () => {
      const response = await testPost(
        app,
        '/api/v1/ocorrencias',
        createIncidentPayload({ value: '500.00' }),
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.value).toBe('500.00')
    })
  })

  describe('GET /api/v1/ocorrencias - List Incidents', () => {
    it('should list incidents with pagination', async () => {
      await testPost(app, '/api/v1/ocorrencias', createIncidentPayload({ driver: 'Driver A' }), {
        headers: authHeaders,
      })
      await testPost(app, '/api/v1/ocorrencias', createIncidentPayload({ driver: 'Driver B' }), {
        headers: authHeaders,
      })

      const response = await testGet(app, '/api/v1/ocorrencias', { headers: authHeaders })

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.length).toBe(2)
    })

    it('should search incidents by keyword', async () => {
      await testPost(
        app,
        '/api/v1/ocorrencias',
        createIncidentPayload({ driver: 'Joao Especial' }),
        { headers: authHeaders }
      )
      await testPost(
        app,
        '/api/v1/ocorrencias',
        createIncidentPayload({ driver: 'Maria Normal' }),
        { headers: authHeaders }
      )

      const response = await testGet(app, '/api/v1/ocorrencias?search=Especial', {
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.length).toBe(1)
      expect(data.data[0].driver).toBe('Joao Especial')
    })
  })

  describe('GET /api/v1/ocorrencias/:id - Get Incident', () => {
    it('should get an incident by ID', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        createIncidentPayload({ description: 'Detalhe teste' }),
        { headers: authHeaders }
      )
      const created = await getJsonResponse<any>(createResponse)

      const response = await testGet(app, `/api/v1/ocorrencias/${created.data.id}`, {
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.description).toBe('Detalhe teste')
    })
  })

  describe('PUT /api/v1/ocorrencias/:id - Update Incident', () => {
    it('should update an incident', async () => {
      const createResponse = await testPost(app, '/api/v1/ocorrencias', createIncidentPayload(), {
        headers: authHeaders,
      })
      const created = await getJsonResponse<any>(createResponse)

      const response = await testPut(
        app,
        `/api/v1/ocorrencias/${created.data.id}`,
        { description: 'Descricao atualizada', status: 'Em andamento' },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.description).toBe('Descricao atualizada')
      expect(data.data.status).toBe('Em andamento')
    })
  })

  describe('DELETE /api/v1/ocorrencias/:id - Delete Incident', () => {
    it('should delete an incident', async () => {
      const createResponse = await testPost(app, '/api/v1/ocorrencias', createIncidentPayload(), {
        headers: authHeaders,
      })
      const created = await getJsonResponse<any>(createResponse)

      const deleteResponse = await testRequest(
        app,
        'DELETE',
        `/api/v1/ocorrencias/${created.data.id}`,
        { headers: authHeaders }
      )

      expect(deleteResponse.status).toBe(200)
      const deleteData = await getJsonResponse<any>(deleteResponse)
      expect(deleteData.success).toBe(true)

      // Verify it's gone (should be 404 or 500 depending on error handler boundary)
      const getResponse = await testGet(app, `/api/v1/ocorrencias/${created.data.id}`, {
        headers: authHeaders,
      })
      expect(getResponse.ok).toBe(false)
    })
  })

  // =============================================
  // LEGACY ENDPOINTS (direct responses)
  // =============================================

  describe('POST /api/v1/ocorrencias/criar - Legacy Create', () => {
    it('should create via legacy endpoint and return directly', async () => {
      const response = await testPost(
        app,
        '/api/v1/ocorrencias/criar',
        createIncidentPayload({ driver: 'Legacy Driver' }),
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      // Legacy endpoint returns incident directly (no { success, data } wrapper)
      expect(data.id).toBeDefined()
      expect(data.driver).toBe('Legacy Driver')
    })
  })

  describe('GET /api/v1/ocorrencias/listar - Legacy List', () => {
    it('should list via legacy endpoint and return array directly', async () => {
      await testPost(app, '/api/v1/ocorrencias', createIncidentPayload(), { headers: authHeaders })

      const response = await testGet(app, '/api/v1/ocorrencias/listar', { headers: authHeaders })

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      // Legacy endpoint returns array directly
      expect(Array.isArray(data)).toBe(true)
      expect(data.length).toBe(1)
    })
  })

  describe('GET /api/v1/ocorrencias/obter/:id - Legacy Get', () => {
    it('should get via legacy endpoint and return directly', async () => {
      const createResponse = await testPost(app, '/api/v1/ocorrencias', createIncidentPayload(), {
        headers: authHeaders,
      })
      const created = await getJsonResponse<any>(createResponse)

      const response = await testGet(app, `/api/v1/ocorrencias/obter/${created.data.id}`, {
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      // Legacy returns directly
      expect(data.id).toBe(created.data.id)
    })
  })

  describe('PUT /api/v1/ocorrencias/editar/:id - Legacy Update', () => {
    it('should update via legacy endpoint', async () => {
      const createResponse = await testPost(app, '/api/v1/ocorrencias', createIncidentPayload(), {
        headers: authHeaders,
      })
      const created = await getJsonResponse<any>(createResponse)

      const response = await testPut(
        app,
        `/api/v1/ocorrencias/editar/${created.data.id}`,
        { description: 'Legacy update' },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.description).toBe('Legacy update')
    })
  })

  describe('DELETE /api/v1/ocorrencias/deletar/:id - Legacy Delete', () => {
    it('should delete via legacy endpoint', async () => {
      const createResponse = await testPost(app, '/api/v1/ocorrencias', createIncidentPayload(), {
        headers: authHeaders,
      })
      const created = await getJsonResponse<any>(createResponse)

      const deleteResponse = await testRequest(
        app,
        'DELETE',
        `/api/v1/ocorrencias/deletar/${created.data.id}`,
        { headers: authHeaders }
      )

      expect(deleteResponse.status).toBe(200)
      const deleteData = await getJsonResponse<any>(deleteResponse)
      expect(deleteData.message).toBe('Ocorrencia deletada com sucesso')
    })
  })

  // =============================================
  // BULK DELETE
  // =============================================

  describe('POST /api/v1/ocorrencias/bulk-delete - Bulk Delete', () => {
    it('should bulk delete incidents', async () => {
      const r1 = await testPost(
        app,
        '/api/v1/ocorrencias',
        createIncidentPayload({ driver: 'Bulk 1' }),
        { headers: authHeaders }
      )
      const r2 = await testPost(
        app,
        '/api/v1/ocorrencias',
        createIncidentPayload({ driver: 'Bulk 2' }),
        { headers: authHeaders }
      )
      const a1 = await getJsonResponse<any>(r1)
      const a2 = await getJsonResponse<any>(r2)

      const response = await testPost(
        app,
        '/api/v1/ocorrencias/bulk-delete',
        [a1.data.id, a2.data.id],
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.message).toContain('2')

      // Verify both are gone
      const listResponse = await testGet(app, '/api/v1/ocorrencias', { headers: authHeaders })
      const listData = await getJsonResponse<any>(listResponse)
      expect(listData.data.length).toBe(0)
    })
  })

  // =============================================
  // FULL LIFECYCLE
  // =============================================

  describe('Full lifecycle: Create -> Update -> Delete', () => {
    it('should complete the full incident lifecycle', async () => {
      // 1. Create
      const createResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        createIncidentPayload({ description: 'Lifecycle Test' }),
        { headers: authHeaders }
      )
      expect(createResponse.status).toBe(200)
      const created = await getJsonResponse<any>(createResponse)
      expect(created.data.status).toBe('Pendente')

      // 2. Update status
      const updateResponse = await testPut(
        app,
        `/api/v1/ocorrencias/${created.data.id}`,
        { status: 'Em andamento', description: 'Em investigacao' },
        { headers: authHeaders }
      )
      expect(updateResponse.status).toBe(200)
      const updated = await getJsonResponse<any>(updateResponse)
      expect(updated.data.status).toBe('Em andamento')

      // 3. Resolve
      const resolveResponse = await testPut(
        app,
        `/api/v1/ocorrencias/${created.data.id}`,
        { status: 'Concluida' },
        { headers: authHeaders }
      )
      expect(resolveResponse.status).toBe(200)
      const resolved = await getJsonResponse<any>(resolveResponse)
      expect(resolved.data.status).toBe('Concluida')

      // 4. Verify final state
      const getResponse = await testGet(app, `/api/v1/ocorrencias/${created.data.id}`, {
        headers: authHeaders,
      })
      expect(getResponse.status).toBe(200)
      const final = await getJsonResponse<any>(getResponse)
      expect(final.data.status).toBe('Concluida')
      expect(final.data.description).toBe('Em investigacao')
    })
  })
})
