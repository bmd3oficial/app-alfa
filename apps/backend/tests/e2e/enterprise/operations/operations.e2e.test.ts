import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { Elysia } from 'elysia'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import {
  createTestUserWithPermissions,
  getAuthHeaders,
  TEST_PERMISSIONS,
} from '../../../helpers/auth.helper'
import {
  createTestApp,
  getJsonResponse,
  testGet,
  testPost,
  testRequest,
} from '../../../helpers/test-app'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../helpers/test-db'

describe('Operations E2E (Success Paths)', () => {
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
    await cleanSpecificTables(['operations'])
    clearPermissionCache()

    const db = getTestDb()
    const user = await createTestUserWithPermissions(db, [
      TEST_PERMISSIONS.OPERATIONS.VIEW,
      TEST_PERMISSIONS.OPERATIONS.CREATE,
    ])
    authHeaders = getAuthHeaders(user.token)
  })

  describe('POST /api/v1/operations - Create Operation', () => {
    it('should create an operation successfully', async () => {
      const response = await testPost(
        app,
        '/api/v1/operations',
        {
          title: 'Transporte SP-RJ',
          description: 'Carga de materiais',
          plannedDate: '2026-04-01T08:00:00.000Z',
          route: 'SP-RJ via Dutra',
          origin: 'Sao Paulo',
          destination: 'Rio de Janeiro',
        },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.title).toBe('Transporte SP-RJ')
      expect(data.data.status).toBe('Planejada')
      expect(data.data.id).toBeDefined()
    })
  })

  describe('GET /api/v1/operations - List Operations', () => {
    it('should list operations', async () => {
      // Create a couple of operations
      await testPost(
        app,
        '/api/v1/operations',
        {
          title: 'Op A',
          plannedDate: '2026-04-01T08:00:00.000Z',
        },
        { headers: authHeaders }
      )
      await testPost(
        app,
        '/api/v1/operations',
        {
          title: 'Op B',
          plannedDate: '2026-04-02T08:00:00.000Z',
        },
        { headers: authHeaders }
      )

      const response = await testGet(app, '/api/v1/operations', { headers: authHeaders })

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.length).toBe(2)
      expect(data.total).toBe(2)
    })
  })

  describe('GET /api/v1/operations/:id - Get Operation', () => {
    it('should get an operation by id', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/operations',
        {
          title: 'Op Detalhe',
          plannedDate: '2026-04-01T08:00:00.000Z',
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<any>(createResponse)
      const operationId = createData.data.id

      const response = await testGet(app, `/api/v1/operations/${operationId}`, {
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.title).toBe('Op Detalhe')
    })
  })

  describe('PUT /api/v1/operations/:id - Update Operation', () => {
    it('should update an operation', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/operations',
        {
          title: 'Op Original',
          plannedDate: '2026-04-01T08:00:00.000Z',
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<any>(createResponse)
      const operationId = createData.data.id

      const response = await testRequest(app, 'PUT', `/api/v1/operations/${operationId}`, {
        body: { title: 'Op Atualizada', notes: 'Notas adicionais' },
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.title).toBe('Op Atualizada')
      expect(data.data.notes).toBe('Notas adicionais')
    })
  })

  describe('POST /api/v1/operations/:id/start - Start Operation', () => {
    it('should start a planned operation', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/operations',
        {
          title: 'Op Iniciar',
          plannedDate: '2026-04-01T08:00:00.000Z',
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<any>(createResponse)
      const operationId = createData.data.id

      const response = await testPost(
        app,
        `/api/v1/operations/${operationId}/start`,
        {},
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.status).toBe('Em Andamento')
      expect(data.data.startedAt).toBeDefined()
    })
  })

  describe('POST /api/v1/operations/:id/complete - Complete Operation', () => {
    it('should complete a started operation', async () => {
      // Create and start
      const createResponse = await testPost(
        app,
        '/api/v1/operations',
        {
          title: 'Op Completar',
          plannedDate: '2026-04-01T08:00:00.000Z',
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<any>(createResponse)
      const operationId = createData.data.id

      await testPost(app, `/api/v1/operations/${operationId}/start`, {}, { headers: authHeaders })

      // Complete
      const response = await testPost(
        app,
        `/api/v1/operations/${operationId}/complete`,
        {},
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.status).toBe('Concluída')
      expect(data.data.completedAt).toBeDefined()
    })
  })

  describe('POST /api/v1/operations/:id/cancel - Cancel Operation', () => {
    it('should cancel a planned operation', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/operations',
        {
          title: 'Op Cancelar',
          plannedDate: '2026-04-01T08:00:00.000Z',
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<any>(createResponse)
      const operationId = createData.data.id

      const response = await testPost(
        app,
        `/api/v1/operations/${operationId}/cancel`,
        { reason: 'Cliente desistiu' },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.status).toBe('Cancelada')
      expect(data.data.cancellationReason).toBe('Cliente desistiu')
    })
  })

  describe('DELETE /api/v1/operations/:id - Delete Operation', () => {
    it('should delete an operation', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/operations',
        {
          title: 'Op Deletar',
          plannedDate: '2026-04-01T08:00:00.000Z',
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<any>(createResponse)
      const operationId = createData.data.id

      const deleteResponse = await testRequest(app, 'DELETE', `/api/v1/operations/${operationId}`, {
        headers: authHeaders,
      })

      expect(deleteResponse.status).toBe(200)
      const deleteData = await getJsonResponse<any>(deleteResponse)
      expect(deleteData.success).toBe(true)

      // Verify it was deleted
      const getResponse = await testGet(app, `/api/v1/operations/${operationId}`, {
        headers: authHeaders,
      })
      expect(getResponse.status).toBe(404)
    })
  })

  describe('Full lifecycle: Create -> Start -> Complete', () => {
    it('should complete the full operation lifecycle', async () => {
      // 1. Create
      const createResponse = await testPost(
        app,
        '/api/v1/operations',
        {
          title: 'Lifecycle Test',
          description: 'Full lifecycle E2E',
          plannedDate: '2026-04-01T08:00:00.000Z',
          route: 'SP-RJ',
          origin: 'Sao Paulo',
          destination: 'Rio de Janeiro',
        },
        { headers: authHeaders }
      )
      expect(createResponse.status).toBe(200)
      const createData = await getJsonResponse<any>(createResponse)
      const operationId = createData.data.id
      expect(createData.data.status).toBe('Planejada')

      // 2. Start
      const startResponse = await testPost(
        app,
        `/api/v1/operations/${operationId}/start`,
        {},
        { headers: authHeaders }
      )
      expect(startResponse.status).toBe(200)
      const startData = await getJsonResponse<any>(startResponse)
      expect(startData.data.status).toBe('Em Andamento')

      // 3. Complete
      const completeResponse = await testPost(
        app,
        `/api/v1/operations/${operationId}/complete`,
        {},
        { headers: authHeaders }
      )
      expect(completeResponse.status).toBe(200)
      const completeData = await getJsonResponse<any>(completeResponse)
      expect(completeData.data.status).toBe('Concluída')
      expect(completeData.data.startedAt).toBeDefined()
      expect(completeData.data.completedAt).toBeDefined()
    })
  })
})
