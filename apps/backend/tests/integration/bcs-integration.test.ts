/**
 * BC Integration Tests for All 3 Bounded Contexts
 *
 * Tests Finance, Incidents, and Operations endpoints with a real database.
 * Focuses on success paths and critical data flows.
 *
 * NOTE: Uses a single top-level describe to share the DB lifecycle (singleton).
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it, setDefaultTimeout } from 'bun:test'

// Integration tests need longer timeout due to DB operations in beforeEach
setDefaultTimeout(30_000)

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
  testPatch,
  testPost,
  testRequest,
} from '../helpers/test-app'
import { cleanSpecificTables, getTestDb, setupTestDb, teardownTestDb } from '../helpers/test-db'

describe('All BCs Integration', () => {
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
    clearPermissionCache()

    const db = getTestDb()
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

  // ============================================================
  // FINANCE BC INTEGRATION TESTS
  // ============================================================

  describe('Finance BC Integration', () => {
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
    })

    describe('Accounts CRUD', () => {
      it('should create an account', async () => {
        const response = await testPost(
          app,
          '/api/v1/financeiro/contas',
          {
            transactionType: 'Frete',
            responsible: 'Admin',
            value: '1000.00',
            dueDate: '2026-03-15T00:00:00.000Z',
            provider: 'Transportadora XYZ',
            accountType: 'pagar',
            description: 'Frete mensal',
          },
          { headers: authHeaders }
        )

        expect(response.status).toBe(200)
        const body = await getJsonResponse<any>(response)
        expect(body.success).toBe(true)
        expect(body.data.id).toBeDefined()
        expect(body.data.value).toBe('1000.00')
        expect(body.data.accountType).toBe('pagar')
        expect(body.data.status).toBe('Pendente')
      })

      it('should list accounts with pagination', async () => {
        // Create 3 accounts
        for (let i = 1; i <= 3; i++) {
          await testPost(
            app,
            '/api/v1/financeiro/contas',
            {
              transactionType: `Tipo ${i}`,
              responsible: 'Admin',
              value: `${i * 100}.00`,
              dueDate: '2026-03-15T00:00:00.000Z',
              provider: `Provider ${i}`,
              accountType: 'pagar',
            },
            { headers: authHeaders }
          )
        }

        const response = await testGet(app, '/api/v1/financeiro/contas?limit=2', {
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
        const body = await getJsonResponse<any>(response)
        expect(body.success).toBe(true)
        expect(Array.isArray(body.data)).toBe(true)
      })

      it('should get account by ID', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/financeiro/contas',
          {
            transactionType: 'Serviço',
            responsible: 'Admin',
            value: '500.00',
            dueDate: '2026-03-15T00:00:00.000Z',
            provider: 'Fornecedor A',
            accountType: 'receber',
          },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)
        const accountId = created.data.id

        const response = await testGet(app, `/api/v1/financeiro/contas/${accountId}`, {
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
        const body = await getJsonResponse<any>(response)
        expect(body.data.id).toBe(accountId)
        expect(body.data.accountType).toBe('receber')
      })

      it('should update an account', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/financeiro/contas',
          {
            transactionType: 'Original',
            responsible: 'Admin',
            value: '100.00',
            dueDate: '2026-03-15T00:00:00.000Z',
            provider: 'Provider',
            accountType: 'pagar',
          },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)

        const response = await testRequest(app, 'PUT', `/api/v1/financeiro/contas/${created.data.id}`, {
          body: { value: '200.00', description: 'Atualizada' },
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
        const body = await getJsonResponse<any>(response)
        expect(body.data.value).toBe('200.00')
        expect(body.data.description).toBe('Atualizada')
      })

      it('should delete an account', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/financeiro/contas',
          {
            transactionType: 'Para Deletar',
            responsible: 'Admin',
            value: '50.00',
            dueDate: '2026-03-15T00:00:00.000Z',
            provider: 'Provider',
            accountType: 'pagar',
          },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)

        const response = await testDelete(app, `/api/v1/financeiro/contas/${created.data.id}`, {
          headers: authHeaders,
        })

        expect(response.status).toBe(200)

        // Verify deleted
        const getResponse = await testGet(app, `/api/v1/financeiro/contas/${created.data.id}`, {
          headers: authHeaders,
        })
        expect(getResponse.status).toBe(404)
      })

      it('should mark account as paid', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/financeiro/contas',
          {
            transactionType: 'Para Pagar',
            responsible: 'Admin',
            value: '300.00',
            dueDate: '2026-03-15T00:00:00.000Z',
            provider: 'Provider',
            accountType: 'pagar',
          },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)

        const response = await testPatch(
          app,
          `/api/v1/financeiro/contas/${created.data.id}/pagar`,
          {},
          { headers: authHeaders }
        )

        expect(response.status).toBe(200)
        const body = await getJsonResponse<any>(response)
        expect(body.data.status).toBe('Pago')
        expect(body.data.paidAt).toBeDefined()
      })
    })

    describe('Financial Summary', () => {
      it('should return financial summary', async () => {
        // Create a few accounts
        await testPost(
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

        const response = await testGet(app, '/api/v1/financeiro/resumo', {
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
        const body = await getJsonResponse<any>(response)
        expect(body.success).toBe(true)
        expect(body.data).toBeDefined()
        // Summary should have at least pending counts
        expect(body.data.pending).toBeDefined()
      })
    })

    describe('Categories CRUD', () => {
      it('should create and list categories', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/financeiro/categorias',
          {
            name: 'Operacional',
            description: 'Custos operacionais',
            color: '#FF0000',
          },
          { headers: authHeaders }
        )

        expect(createResponse.status).toBe(200)
        const created = await getJsonResponse<any>(createResponse)
        expect(created.data.name).toBe('Operacional')

        const listResponse = await testGet(app, '/api/v1/financeiro/categorias', {
          headers: authHeaders,
        })
        expect(listResponse.status).toBe(200)
      })

      it('should update a category', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/financeiro/categorias',
          { name: 'Original' },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)

        const response = await testRequest(
          app,
          'PUT',
          `/api/v1/financeiro/categorias/${created.data.id}`,
          {
            body: { name: 'Atualizada', color: '#00FF00' },
            headers: authHeaders,
          }
        )

        expect(response.status).toBe(200)
        const body = await getJsonResponse<any>(response)
        expect(body.data.name).toBe('Atualizada')
      })

      it('should delete a category', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/financeiro/categorias',
          { name: 'Para Deletar' },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)

        const response = await testDelete(app, `/api/v1/financeiro/categorias/${created.data.id}`, {
          headers: authHeaders,
        })
        expect(response.status).toBe(200)
      })
    })

    describe('Cost Centers CRUD', () => {
      it('should create and list cost centers', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/financeiro/centros-custo',
          {
            code: 'CC001',
            name: 'Logística',
            description: 'Centro de custo logística',
          },
          { headers: authHeaders }
        )

        expect(createResponse.status).toBe(200)
        const created = await getJsonResponse<any>(createResponse)
        expect(created.data.code).toBe('CC001')

        const listResponse = await testGet(app, '/api/v1/financeiro/centros-custo', {
          headers: authHeaders,
        })
        expect(listResponse.status).toBe(200)
      })
    })

    describe('Payment Methods CRUD', () => {
      it('should create and list payment methods', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/financeiro/metodos-pagamento',
          {
            name: 'Pix',
            description: 'Pagamento via Pix',
          },
          { headers: authHeaders }
        )

        expect(createResponse.status).toBe(200)
        const created = await getJsonResponse<any>(createResponse)
        expect(created.data.name).toBe('Pix')

        const listResponse = await testGet(app, '/api/v1/financeiro/metodos-pagamento', {
          headers: authHeaders,
        })
        expect(listResponse.status).toBe(200)
      })
    })

    describe('Bank Accounts CRUD', () => {
      it('should create and list bank accounts', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/financeiro/contas-bancarias',
          {
            bankName: 'Banco do Brasil',
            accountNumber: '12345-6',
            agency: '0001',
            accountType: 'Corrente',
          },
          { headers: authHeaders }
        )

        expect(createResponse.status).toBe(200)
        const created = await getJsonResponse<any>(createResponse)
        expect(created.data.bankName).toBe('Banco do Brasil')

        const listResponse = await testGet(app, '/api/v1/financeiro/contas-bancarias', {
          headers: authHeaders,
        })
        expect(listResponse.status).toBe(200)
      })
    })

    describe('Overdue and Status Filters', () => {
      it('should get overdue accounts', async () => {
        // Create an account with past due date
        await testPost(
          app,
          '/api/v1/financeiro/contas',
          {
            transactionType: 'Vencida',
            responsible: 'Admin',
            value: '100.00',
            dueDate: '2025-01-01T00:00:00.000Z', // Past date
            provider: 'Provider',
            accountType: 'pagar',
          },
          { headers: authHeaders }
        )

        const response = await testGet(app, '/api/v1/financeiro/contas/vencidas', {
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
      })

      it('should get accounts by status', async () => {
        await testPost(
          app,
          '/api/v1/financeiro/contas',
          {
            transactionType: 'Pendente',
            responsible: 'Admin',
            value: '100.00',
            dueDate: '2026-03-15T00:00:00.000Z',
            provider: 'Provider',
            accountType: 'pagar',
          },
          { headers: authHeaders }
        )

        const response = await testGet(app, '/api/v1/financeiro/contas/status/Pendente', {
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
      })
    })

    describe('Bulk Actions', () => {
      it('should perform bulk mark as paid', async () => {
        // Create 2 accounts
        const ids: number[] = []
        for (let i = 0; i < 2; i++) {
          const r = await testPost(
            app,
            '/api/v1/financeiro/contas',
            {
              transactionType: `Bulk ${i}`,
              responsible: 'Admin',
              value: '100.00',
              dueDate: '2026-03-15T00:00:00.000Z',
              provider: 'Provider',
              accountType: 'pagar',
            },
            { headers: authHeaders }
          )
          const d = await getJsonResponse<any>(r)
          ids.push(d.data.id)
        }

        const response = await testPost(
          app,
          '/api/v1/financeiro/contas/bulk-action',
          {
            action: 'mark_paid',
            account_ids: ids,
          },
          { headers: authHeaders }
        )

        expect(response.status).toBe(200)
      })
    })
  })

  // ============================================================
  // INCIDENTS BC INTEGRATION TESTS
  // ============================================================

  describe('Incidents BC Integration', () => {
    beforeEach(async () => {
      await cleanSpecificTables([
        'account_attachments',
        'accounts',
        'incident_attachments',
        'incidents',
      ])
      clearPermissionCache()
    })

    describe('Incidents CRUD', () => {
      it('should create an incident', async () => {
        const response = await testPost(
          app,
          '/api/v1/ocorrencias',
          {
            incidentType: 'Acidente',
            driver: 'João Silva',
            location: 'Rodovia BR-101 km 150',
            date: '2026-02-13',
            time: '14:30',
            description: 'Colisão traseira leve',
            value: '1200.00',
            cidade: 'Florianópolis',
            estado: 'SC',
          },
          { headers: authHeaders }
        )

        expect(response.status).toBe(200)
        const data = await getJsonResponse<any>(response)
        expect(data.success).toBe(true)
        expect(data.data.incidentType).toBe('Acidente')
        expect(data.data.driver).toBe('João Silva')
        expect(data.data.id).toBeDefined()
      })

      it('should list incidents', async () => {
        // Create 2 incidents
        for (let i = 0; i < 2; i++) {
          await testPost(
            app,
            '/api/v1/ocorrencias',
            {
              incidentType: `Tipo ${i}`,
              driver: `Motorista ${i}`,
              location: `Local ${i}`,
              date: '2026-02-13',
              time: '10:00',
            },
            { headers: authHeaders }
          )
        }

        const response = await testGet(app, '/api/v1/ocorrencias', {
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
        const data = await getJsonResponse<any>(response)
        expect(data.success).toBe(true)
      })

      it('should get incident by ID', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/ocorrencias',
          {
            incidentType: 'Multa',
            driver: 'Carlos',
            location: 'Centro',
            date: '2026-02-13',
            time: '11:00',
          },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)
        const incidentId = created.data.id

        const response = await testGet(app, `/api/v1/ocorrencias/${incidentId}`, {
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
        const data = await getJsonResponse<any>(response)
        expect(data.success).toBe(true)
        expect(data.data.id).toBe(incidentId)
      })

      it('should update an incident', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/ocorrencias',
          {
            incidentType: 'Original',
            driver: 'Pedro',
            location: 'Rua A',
            date: '2026-02-13',
            time: '09:00',
          },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)
        const incidentId = created.data.id

        const response = await testRequest(app, 'PUT', `/api/v1/ocorrencias/${incidentId}`, {
          body: {
            incidentType: 'Atualizado',
            description: 'Descrição atualizada',
            status: 'Em andamento',
          },
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
        const data = await getJsonResponse<any>(response)
        expect(data.success).toBe(true)
        expect(data.data.incidentType).toBe('Atualizado')
      })

      it('should delete an incident', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/ocorrencias',
          {
            incidentType: 'Para Deletar',
            driver: 'Ana',
            location: 'Rua B',
            date: '2026-02-13',
            time: '08:00',
          },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)
        const incidentId = created.data.id

        const response = await testDelete(app, `/api/v1/ocorrencias/${incidentId}`, {
          headers: authHeaders,
        })

        expect(response.status).toBe(200)

        // Verify deleted
        const getResponse = await testGet(app, `/api/v1/ocorrencias/${incidentId}`, {
          headers: authHeaders,
        })
        expect(getResponse.status).toBe(404)
      })

      it('should bulk delete incidents', async () => {
        const ids: number[] = []
        for (let i = 0; i < 3; i++) {
          const r = await testPost(
            app,
            '/api/v1/ocorrencias',
            {
              incidentType: `Bulk ${i}`,
              driver: `M${i}`,
              location: `L${i}`,
              date: '2026-02-13',
              time: '10:00',
            },
            { headers: authHeaders }
          )
          const d = await getJsonResponse<any>(r)
          ids.push(d.data.id)
        }

        const response = await testPost(app, '/api/v1/ocorrencias/bulk-delete', ids, {
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
        const data = await getJsonResponse<any>(response)
        expect(data.message).toContain('3')
      })
    })

    describe('Legacy Endpoint Aliases', () => {
      it('should list via /listar', async () => {
        await testPost(
          app,
          '/api/v1/ocorrencias',
          {
            incidentType: 'Test',
            driver: 'Driver',
            location: 'Location',
            date: '2026-02-13',
            time: '10:00',
          },
          { headers: authHeaders }
        )

        const response = await testGet(app, '/api/v1/ocorrencias/listar', {
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
      })

      it('should create via /criar', async () => {
        const response = await testPost(
          app,
          '/api/v1/ocorrencias/criar',
          {
            incidentType: 'Legacy Create',
            driver: 'Driver',
            location: 'Location',
            date: '2026-02-13',
            time: '10:00',
          },
          { headers: authHeaders }
        )

        expect(response.status).toBe(200)
      })

      it('should get via /obter/:id', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/ocorrencias',
          {
            incidentType: 'Test',
            driver: 'Driver',
            location: 'Loc',
            date: '2026-02-13',
            time: '10:00',
          },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)
        const incidentId = created.data.id

        const response = await testGet(app, `/api/v1/ocorrencias/obter/${incidentId}`, {
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
      })

      it('should update via /editar/:id', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/ocorrencias',
          {
            incidentType: 'Original',
            driver: 'Driver',
            location: 'Loc',
            date: '2026-02-13',
            time: '10:00',
          },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)
        const incidentId = created.data.id

        const response = await testRequest(app, 'PUT', `/api/v1/ocorrencias/editar/${incidentId}`, {
          body: { incidentType: 'Updated via Legacy' },
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
      })

      it('should delete via /deletar/:id', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/ocorrencias',
          {
            incidentType: 'To Delete',
            driver: 'Driver',
            location: 'Loc',
            date: '2026-02-13',
            time: '10:00',
          },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)
        const incidentId = created.data.id

        const response = await testDelete(app, `/api/v1/ocorrencias/deletar/${incidentId}`, {
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
      })
    })
  })

  // ============================================================
  // OPERATIONS BC INTEGRATION TESTS
  // ============================================================

  describe('Operations BC Integration', () => {
    beforeEach(async () => {
      await cleanSpecificTables(['operations'])
      clearPermissionCache()
    })

    describe('Operations CRUD', () => {
      it('should create an operation', async () => {
        const response = await testPost(
          app,
          '/api/v1/operations',
          {
            title: 'Transporte SP-RJ',
            description: 'Carga pesada',
            plannedDate: '2026-04-01T08:00:00.000Z',
            route: 'Via Dutra',
            origin: 'São Paulo',
            destination: 'Rio de Janeiro',
          },
          { headers: authHeaders }
        )

        expect(response.status).toBe(200)
        const data = await getJsonResponse<any>(response)
        expect(data.success).toBe(true)
        expect(data.data.title).toBe('Transporte SP-RJ')
        expect(data.data.status).toBe('Planejada')
      })

      it('should list operations with filters', async () => {
        // Create operations
        await testPost(
          app,
          '/api/v1/operations',
          { title: 'Op A', plannedDate: '2026-04-01T08:00:00.000Z' },
          { headers: authHeaders }
        )
        await testPost(
          app,
          '/api/v1/operations',
          { title: 'Op B', plannedDate: '2026-04-02T08:00:00.000Z' },
          { headers: authHeaders }
        )

        // List all
        const allResponse = await testGet(app, '/api/v1/operations', { headers: authHeaders })
        expect(allResponse.status).toBe(200)
        const allData = await getJsonResponse<any>(allResponse)
        expect(allData.total).toBe(2)

        // Filter by status
        const filteredResponse = await testGet(app, '/api/v1/operations?status=Planejada', {
          headers: authHeaders,
        })
        expect(filteredResponse.status).toBe(200)
        const filteredData = await getJsonResponse<any>(filteredResponse)
        expect(filteredData.total).toBe(2)

        // Search
        const searchResponse = await testGet(app, '/api/v1/operations?search=Op A', {
          headers: authHeaders,
        })
        expect(searchResponse.status).toBe(200)
      })

      it('should get operation by ID', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/operations',
          { title: 'Detail Op', plannedDate: '2026-04-01T08:00:00.000Z' },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)

        const response = await testGet(app, `/api/v1/operations/${created.data.id}`, {
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
        const data = await getJsonResponse<any>(response)
        expect(data.data.title).toBe('Detail Op')
      })

      it('should update an operation', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/operations',
          { title: 'Original', plannedDate: '2026-04-01T08:00:00.000Z' },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)

        const response = await testRequest(app, 'PUT', `/api/v1/operations/${created.data.id}`, {
          body: { title: 'Updated', notes: 'New notes' },
          headers: authHeaders,
        })

        expect(response.status).toBe(200)
        const data = await getJsonResponse<any>(response)
        expect(data.data.title).toBe('Updated')
        expect(data.data.notes).toBe('New notes')
      })

      it('should delete an operation', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/operations',
          { title: 'To Delete', plannedDate: '2026-04-01T08:00:00.000Z' },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)

        const deleteResponse = await testRequest(
          app,
          'DELETE',
          `/api/v1/operations/${created.data.id}`,
          { headers: authHeaders }
        )
        expect(deleteResponse.status).toBe(200)

        // Verify deleted
        const getResponse = await testGet(app, `/api/v1/operations/${created.data.id}`, {
          headers: authHeaders,
        })
        expect(getResponse.status).toBe(404)
      })
    })

    describe('Status Transitions', () => {
      it('should transition Planejada -> Em Andamento -> Concluída', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/operations',
          { title: 'Lifecycle', plannedDate: '2026-04-01T08:00:00.000Z' },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)
        const id = created.data.id

        // Start
        const startResponse = await testPost(
          app,
          `/api/v1/operations/${id}/start`,
          {},
          {
            headers: authHeaders,
          }
        )
        expect(startResponse.status).toBe(200)
        const started = await getJsonResponse<any>(startResponse)
        expect(started.data.status).toBe('Em Andamento')
        expect(started.data.startedAt).toBeDefined()

        // Complete
        const completeResponse = await testPost(
          app,
          `/api/v1/operations/${id}/complete`,
          {},
          {
            headers: authHeaders,
          }
        )
        expect(completeResponse.status).toBe(200)
        const completed = await getJsonResponse<any>(completeResponse)
        expect(completed.data.status).toBe('Concluída')
        expect(completed.data.completedAt).toBeDefined()
      })

      it('should transition Planejada -> Cancelada', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/operations',
          { title: 'To Cancel', plannedDate: '2026-04-01T08:00:00.000Z' },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)

        const response = await testPost(
          app,
          `/api/v1/operations/${created.data.id}/cancel`,
          { reason: 'Cliente cancelou' },
          { headers: authHeaders }
        )

        expect(response.status).toBe(200)
        const data = await getJsonResponse<any>(response)
        expect(data.data.status).toBe('Cancelada')
        expect(data.data.cancellationReason).toBe('Cliente cancelou')
      })

      it('should transition Em Andamento -> Cancelada', async () => {
        const createResponse = await testPost(
          app,
          '/api/v1/operations',
          { title: 'Start then Cancel', plannedDate: '2026-04-01T08:00:00.000Z' },
          { headers: authHeaders }
        )
        const created = await getJsonResponse<any>(createResponse)
        const id = created.data.id

        // Start
        await testPost(app, `/api/v1/operations/${id}/start`, {}, { headers: authHeaders })

        // Cancel
        const response = await testPost(
          app,
          `/api/v1/operations/${id}/cancel`,
          { reason: 'Problema no veículo' },
          { headers: authHeaders }
        )

        expect(response.status).toBe(200)
        const data = await getJsonResponse<any>(response)
        expect(data.data.status).toBe('Cancelada')
      })
    })
  })
})
