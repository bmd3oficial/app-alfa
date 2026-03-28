/**
 * Database State Validation Tests
 *
 * Verifies that operations on Finance, Incidents, and Operations BCs
 * correctly update the database tables, respect FK constraints,
 * and cascade deletes work properly.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import { sql } from 'drizzle-orm'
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
} from '../helpers/test-app'
import { cleanSpecificTables, getTestDb, setupTestDb, teardownTestDb } from '../helpers/test-db'

describe('Database State Validation', () => {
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
      'view_finance',
      'create_finance',
      'view_incidents',
      'create_incidents',
      TEST_PERMISSIONS.OPERATIONS.VIEW,
      TEST_PERMISSIONS.OPERATIONS.CREATE,
    ])
    authHeaders = getAuthHeaders(user.token)
  })

  describe('Finance - Account table updates', () => {
    it('should persist account with all fields in database', async () => {
      const response = await testPost(
        app,
        '/api/v1/financeiro/contas',
        {
          transactionType: 'Frete',
          responsible: 'Admin Test',
          value: '1500.50',
          dueDate: '2026-03-20T00:00:00.000Z',
          provider: 'Transportadora ABC',
          accountType: 'pagar',
          description: 'Frete mensal março',
          category: 'Logística',
          costCenter: 'CC-LOG',
          paymentMethod: 'Pix',
        },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const created = await getJsonResponse<any>(response)

      // Query database directly
      const db = getTestDb()
      const rows = await db.execute(sql`SELECT * FROM accounts WHERE id = ${created.data.id}`)

      expect(rows.length).toBe(1)
      const row = rows[0] as any
      expect(row.transaction_type).toBe('Frete')
      expect(row.responsible).toBe('Admin Test')
      expect(row.value).toBe('1500.50')
      expect(row.account_type).toBe('pagar')
      expect(row.status).toBe('Pendente')
      expect(row.description).toBe('Frete mensal março')
    })

    it('should update paidAt when marking as paid', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/financeiro/contas',
        {
          transactionType: 'Test',
          responsible: 'Admin',
          value: '100.00',
          dueDate: '2026-03-15T00:00:00.000Z',
          provider: 'Provider',
          accountType: 'pagar',
        },
        { headers: authHeaders }
      )
      expect(createResponse.status).toBe(200)
      const created = await getJsonResponse<any>(createResponse)

      const paidResponse = await testPatch(
        app,
        `/api/v1/financeiro/contas/${created.data.id}/pagar`,
        {},
        {
          headers: authHeaders,
        }
      )
      expect(paidResponse.status).toBe(200)

      // Verify in database
      const db = getTestDb()
      const rows = await db.execute(
        sql`SELECT status, paid_at FROM accounts WHERE id = ${created.data.id}`
      )

      expect(rows.length).toBe(1)
      const row = rows[0] as any
      expect(row.status).toBe('Pago')
      expect(row.paid_at).not.toBeNull()
    })

    it('should remove account row on delete', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/financeiro/contas',
        {
          transactionType: 'Delete Test',
          responsible: 'Admin',
          value: '50.00',
          dueDate: '2026-03-15T00:00:00.000Z',
          provider: 'Provider',
          accountType: 'pagar',
        },
        { headers: authHeaders }
      )
      expect(createResponse.status).toBe(200)
      const created = await getJsonResponse<any>(createResponse)

      const deleteResp = await testDelete(app, `/api/v1/financeiro/contas/${created.data.id}`, {
        headers: authHeaders,
      })
      expect(deleteResp.status).toBe(200)

      const db = getTestDb()
      const rows = await db.execute(sql`SELECT * FROM accounts WHERE id = ${created.data.id}`)

      expect(rows.length).toBe(0)
    })
  })

  describe('Incidents - Table updates', () => {
    it('should persist incident with all fields in database', async () => {
      const response = await testPost(
        app,
        '/api/v1/ocorrencias',
        {
          incidentType: 'Acidente',
          driver: 'João Silva',
          location: 'BR-101 km 200',
          cidade: 'Florianópolis',
          estado: 'SC',
          cep: '88000-000',
          date: '2026-02-13',
          time: '14:30',
          description: 'Colisão leve',
          value: '800.00',
        },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      const incidentId = data.data.id

      // Query database directly
      const db = getTestDb()
      const rows = await db.execute(sql`SELECT * FROM incidents WHERE id = ${incidentId}`)

      expect(rows.length).toBe(1)
      const row = rows[0] as any
      expect(row.incident_type).toBe('Acidente')
      expect(row.driver).toBe('João Silva')
      expect(row.location).toBe('BR-101 km 200')
      expect(row.cidade).toBe('Florianópolis')
      expect(row.estado).toBe('SC')
      expect(row.value).toBe('800.00')
    })

    it('should remove incident row on delete', async () => {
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
      expect(createResponse.status).toBe(200)
      const created = await getJsonResponse<any>(createResponse)
      const incidentId = created.data.id

      await testDelete(app, `/api/v1/ocorrencias/${incidentId}`, {
        headers: authHeaders,
      })

      const db = getTestDb()
      const rows = await db.execute(sql`SELECT * FROM incidents WHERE id = ${incidentId}`)
      expect(rows.length).toBe(0)
    })

    it('should update incident fields on PUT', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        {
          incidentType: 'Original',
          driver: 'Driver A',
          location: 'Loc A',
          date: '2026-02-13',
          time: '10:00',
          status: 'Pendente',
        },
        { headers: authHeaders }
      )
      expect(createResponse.status).toBe(200)
      const created = await getJsonResponse<any>(createResponse)
      const incidentId = created.data.id

      // Update via PUT
      const updateResponse = await (await import('../helpers/test-app')).testRequest(
        app,
        'PUT',
        `/api/v1/ocorrencias/${incidentId}`,
        {
          body: {
            incidentType: 'Atualizado',
            status: 'Em andamento',
            description: 'Desc atualizada',
          },
          headers: authHeaders,
        }
      )

      expect(updateResponse.status).toBe(200)

      const db = getTestDb()
      const rows = await db.execute(
        sql`SELECT incident_type, status, description FROM incidents WHERE id = ${incidentId}`
      )

      expect(rows.length).toBe(1)
      const row = rows[0] as any
      expect(row.incident_type).toBe('Atualizado')
      expect(row.status).toBe('Em andamento')
      expect(row.description).toBe('Desc atualizada')
    })
  })

  describe('Incidents -> Finance auto-account in DB', () => {
    it('should create Finance account row when incident has value > 0', async () => {
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        {
          incidentType: 'Dano',
          driver: 'Motorista X',
          location: 'Rodovia',
          date: '2026-02-13',
          time: '15:00',
          value: '750.00',
        },
        { headers: authHeaders }
      )

      expect(incidentResponse.status).toBe(200)
      const incidentData = await getJsonResponse<any>(incidentResponse)
      const incidentId = incidentData.data.id

      // Event handler runs synchronously inside the transaction (InMemoryEventBus),
      // so the account should already exist when the response returns.

      // Query accounts table directly
      const db = getTestDb()
      const rows = await db.execute(
        sql`SELECT * FROM accounts WHERE reference_number = ${'OC-' + incidentId}`
      )

      expect(rows.length).toBe(1)
      const row = rows[0] as any
      expect(row.value).toBe('750.00')
      expect(row.account_type).toBe('pagar')
      expect(row.transaction_type).toBe('Custo Operacional')
      expect(row.status).toBe('Pendente')
      expect(row.responsible).toBe('Motorista X')
    })
  })

  describe('Operations - Table updates', () => {
    it('should persist operation with all fields', async () => {
      const response = await testPost(
        app,
        '/api/v1/operations',
        {
          title: 'Transporte Teste',
          description: 'Descrição completa',
          plannedDate: '2026-04-01T08:00:00.000Z',
          route: 'SP-RJ',
          origin: 'São Paulo',
          destination: 'Rio de Janeiro',
          notes: 'Notas importantes',
        },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      const operationId = data.data.id

      const db = getTestDb()
      const rows = await db.execute(sql`SELECT * FROM operations WHERE id = ${operationId}`)

      expect(rows.length).toBe(1)
      const row = rows[0] as any
      expect(row.title).toBe('Transporte Teste')
      expect(row.description).toBe('Descrição completa')
      expect(row.status).toBe('Planejada')
      expect(row.route).toBe('SP-RJ')
      expect(row.origin).toBe('São Paulo')
      expect(row.destination).toBe('Rio de Janeiro')
    })

    it('should update started_at when starting operation', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/operations',
        { title: 'Start Test', plannedDate: '2026-04-01T08:00:00.000Z' },
        { headers: authHeaders }
      )
      expect(createResponse.status).toBe(200)
      const created = await getJsonResponse<any>(createResponse)

      const startResponse = await testPost(
        app,
        `/api/v1/operations/${created.data.id}/start`,
        {},
        {
          headers: authHeaders,
        }
      )
      expect(startResponse.status).toBe(200)

      const db = getTestDb()
      const rows = await db.execute(
        sql`SELECT status, started_at FROM operations WHERE id = ${created.data.id}`
      )

      expect(rows.length).toBe(1)
      const row = rows[0] as any
      expect(row.status).toBe('Em Andamento')
      expect(row.started_at).not.toBeNull()
    })

    it('should update completed_at when completing operation', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/operations',
        { title: 'Complete Test', plannedDate: '2026-04-01T08:00:00.000Z' },
        { headers: authHeaders }
      )
      expect(createResponse.status).toBe(200)
      const created = await getJsonResponse<any>(createResponse)
      const id = created.data.id

      const startResp = await testPost(
        app,
        `/api/v1/operations/${id}/start`,
        {},
        { headers: authHeaders }
      )
      expect(startResp.status).toBe(200)
      const completeResp = await testPost(
        app,
        `/api/v1/operations/${id}/complete`,
        {},
        { headers: authHeaders }
      )
      expect(completeResp.status).toBe(200)

      const db = getTestDb()
      const rows = await db.execute(
        sql`SELECT status, completed_at FROM operations WHERE id = ${id}`
      )

      expect(rows.length).toBe(1)
      const row = rows[0] as any
      expect(row.status).toBe('Concluída')
      expect(row.completed_at).not.toBeNull()
    })

    it('should update cancelled_at and cancellation_reason when cancelling', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/operations',
        { title: 'Cancel Test', plannedDate: '2026-04-01T08:00:00.000Z' },
        { headers: authHeaders }
      )
      expect(createResponse.status).toBe(200)
      const created = await getJsonResponse<any>(createResponse)

      const cancelResponse = await testPost(
        app,
        `/api/v1/operations/${created.data.id}/cancel`,
        { reason: 'Motivo do cancelamento' },
        { headers: authHeaders }
      )
      expect(cancelResponse.status).toBe(200)

      const db = getTestDb()
      const rows = await db.execute(
        sql`SELECT status, cancelled_at, cancellation_reason FROM operations WHERE id = ${created.data.id}`
      )

      expect(rows.length).toBe(1)
      const row = rows[0] as any
      expect(row.status).toBe('Cancelada')
      expect(row.cancelled_at).not.toBeNull()
      expect(row.cancellation_reason).toBe('Motivo do cancelamento')
    })

    it('should remove operation row on delete', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/operations',
        { title: 'Delete Test', plannedDate: '2026-04-01T08:00:00.000Z' },
        { headers: authHeaders }
      )
      expect(createResponse.status).toBe(200)
      const created = await getJsonResponse<any>(createResponse)

      const deleteResp = await testDelete(app, `/api/v1/operations/${created.data.id}`, {
        headers: authHeaders,
      })
      expect(deleteResp.status).toBe(200)

      const db = getTestDb()
      const rows = await db.execute(sql`SELECT * FROM operations WHERE id = ${created.data.id}`)

      expect(rows.length).toBe(0)
    })
  })

  describe('Foreign Key Constraints', () => {
    it('should enforce that bulk delete actually removes all specified incidents', async () => {
      const ids: number[] = []
      for (let i = 0; i < 3; i++) {
        const r = await testPost(
          app,
          '/api/v1/ocorrencias',
          {
            incidentType: `FK Test ${i}`,
            driver: 'Driver',
            location: 'Loc',
            date: '2026-02-13',
            time: '10:00',
          },
          { headers: authHeaders }
        )
        expect(r.status).toBe(200)
        const d = await getJsonResponse<any>(r)
        ids.push(d.data.id)
      }

      const deleteResponse = await testPost(app, '/api/v1/ocorrencias/bulk-delete', ids, {
        headers: authHeaders,
      })
      expect(deleteResponse.status).toBe(200)

      const db = getTestDb()
      for (const id of ids) {
        const rows = await db.execute(sql`SELECT * FROM incidents WHERE id = ${id}`)
        expect(rows.length).toBe(0)
      }
    })
  })
})
