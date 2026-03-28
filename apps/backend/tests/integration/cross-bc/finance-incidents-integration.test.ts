/**
 * Cross-BC Integration Tests: Finance <-> Incidents
 *
 * Tests the critical event-driven integration where creating an incident
 * with value > 0 automatically creates a Finance account (payable).
 *
 * This uses the test app with InMemoryEventBus which processes events
 * synchronously, so we don't need sleep() or polling.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { Elysia } from 'elysia'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import { createTestUserWithPermissions, getAuthHeaders } from '../../helpers/auth.helper'
import { createTestApp, getJsonResponse, testGet, testPost } from '../../helpers/test-app'
import { cleanSpecificTables, getTestDb, setupTestDb, teardownTestDb } from '../../helpers/test-db'

describe('Finance <-> Incidents Cross-BC Integration', () => {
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
    ])
    clearPermissionCache()

    const db = getTestDb()
    const user = await createTestUserWithPermissions(db, [
      'view_incidents',
      'create_incidents',
      'view_finance',
      'create_finance',
    ])
    authHeaders = getAuthHeaders(user.token)
  })

  function createIncidentPayload(overrides: Record<string, unknown> = {}) {
    return {
      incidentType: 'Acidente',
      driver: 'Carlos Motorista',
      location: 'BR-101 km 42',
      cidade: 'Florianopolis',
      estado: 'SC',
      date: '2026-03-15',
      time: '14:30',
      description: 'Colisao no acostamento',
      ...overrides,
    }
  }

  /** Helper to get finance accounts array from the envelope response */
  async function getFinanceAccounts(app: Elysia, headers: Record<string, string>) {
    const response = await testGet(app, '/api/v1/financeiro/contas', { headers })
    expect(response.status).toBe(200)
    const body = await getJsonResponse<any>(response)
    return body.data as any[]
  }

  // =============================================
  // AUTO FINANCE ACCOUNT CREATION
  // =============================================

  describe('Auto-account creation on incident creation', () => {
    it('should create a Finance account when incident value > 0', async () => {
      // 1. Create incident with value
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        createIncidentPayload({ value: '500.00' }),
        { headers: authHeaders }
      )
      expect(incidentResponse.status).toBe(200)
      const incidentData = await getJsonResponse<any>(incidentResponse)
      const incidentId = incidentData.data.id

      // 2. Check finance accounts - the event handler should have created one
      const accounts = await getFinanceAccounts(app, authHeaders)

      // Should have exactly 1 auto-created account
      expect(Array.isArray(accounts)).toBe(true)
      expect(accounts.length).toBe(1)

      const account = accounts[0]
      expect(account.accountType).toBe('pagar')
      expect(account.value).toBe('500.00')
      expect(account.status).toBe('Pendente')
      expect(account.responsible).toBe('Carlos Motorista')
      expect(account.transactionType).toBe('Custo Operacional')
      expect(account.provider).toBe('Ocorrencia: Acidente')
      expect(account.referenceNumber).toBe(`OC-${incidentId}`)
      expect(account.description).toContain(`#${incidentId}`)
      expect(account.category).toBe('Operacional')

      // Due date should be ~30 days from now
      const dueDate = new Date(account.dueDate)
      const now = new Date()
      const daysDiff = Math.round((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      expect(daysDiff).toBeGreaterThanOrEqual(29)
      expect(daysDiff).toBeLessThanOrEqual(31)
    })

    it('should NOT create a Finance account when incident value = 0', async () => {
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        createIncidentPayload({ value: '0' }),
        { headers: authHeaders }
      )
      expect(incidentResponse.status).toBe(200)

      const accounts = await getFinanceAccounts(app, authHeaders)
      expect(accounts.length).toBe(0)
    })

    it('should NOT create a Finance account when incident has no value', async () => {
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        createIncidentPayload(), // No value field
        { headers: authHeaders }
      )
      expect(incidentResponse.status).toBe(200)

      const accounts = await getFinanceAccounts(app, authHeaders)
      expect(accounts.length).toBe(0)
    })

    it('should NOT create a Finance account when incident value is negative', async () => {
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        createIncidentPayload({ value: '-100.00' }),
        { headers: authHeaders }
      )
      expect(incidentResponse.status).toBe(200)

      const accounts = await getFinanceAccounts(app, authHeaders)
      expect(accounts.length).toBe(0)
    })

    it('should use incident description in finance account when available', async () => {
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        createIncidentPayload({ value: '750.00', description: 'Pneu furado na rodovia' }),
        { headers: authHeaders }
      )
      const incidentData = await getJsonResponse<any>(incidentResponse)
      const incidentId = incidentData.data.id

      const accounts = await getFinanceAccounts(app, authHeaders)

      expect(accounts[0].description).toContain('Pneu furado na rodovia')
      expect(accounts[0].description).toContain(`#${incidentId}`)
    })

    it('should use incident type as fallback description when description is null', async () => {
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        createIncidentPayload({ value: '200.00', description: null }),
        { headers: authHeaders }
      )
      const incidentData = await getJsonResponse<any>(incidentResponse)
      const incidentId = incidentData.data.id

      const accounts = await getFinanceAccounts(app, authHeaders)

      expect(accounts[0].description).toContain('Acidente')
      expect(accounts[0].description).toContain(`#${incidentId}`)
    })
  })

  // =============================================
  // CONCURRENT INCIDENT CREATION
  // =============================================

  describe('Concurrent incident creation', () => {
    it('should handle multiple incidents with values creating separate accounts', async () => {
      // Create 5 incidents with different values
      const promises = Array.from({ length: 5 }, (_, i) =>
        testPost(
          app,
          '/api/v1/ocorrencias',
          createIncidentPayload({
            driver: `Driver ${i + 1}`,
            value: `${(i + 1) * 100}.00`,
          }),
          { headers: authHeaders }
        )
      )

      const responses = await Promise.all(promises)

      // All incidents should be created
      for (const response of responses) {
        expect(response.status).toBe(200)
      }

      // All 5 should have finance accounts
      const accounts = await getFinanceAccounts(app, authHeaders)
      expect(accounts.length).toBe(5)

      // Verify all values are correct
      const values = accounts
        .map((a: any) => parseFloat(a.value))
        .sort((a: number, b: number) => a - b)
      expect(values).toEqual([100, 200, 300, 400, 500])
    })

    it('should handle mixed incidents (with and without value) correctly', async () => {
      // 3 with value, 2 without
      const incidentsToCreate = [
        createIncidentPayload({ driver: 'With Value 1', value: '100.00' }),
        createIncidentPayload({ driver: 'Without Value 1' }), // no value
        createIncidentPayload({ driver: 'With Value 2', value: '200.00' }),
        createIncidentPayload({ driver: 'Without Value 2', value: '0' }), // zero value
        createIncidentPayload({ driver: 'With Value 3', value: '300.00' }),
      ]

      for (const incident of incidentsToCreate) {
        const response = await testPost(app, '/api/v1/ocorrencias', incident, {
          headers: authHeaders,
        })
        expect(response.status).toBe(200)
      }

      // Only 3 should have accounts
      const accounts = await getFinanceAccounts(app, authHeaders)
      expect(accounts.length).toBe(3)
    })
  })

  // =============================================
  // LEGACY ENDPOINT ALSO TRIGGERS EVENT
  // =============================================

  describe('Legacy endpoints also trigger finance integration', () => {
    it('should create finance account from legacy /criar endpoint', async () => {
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias/criar',
        createIncidentPayload({ value: '350.00' }),
        { headers: authHeaders }
      )
      expect(incidentResponse.status).toBe(200)
      const incidentData = await getJsonResponse<any>(incidentResponse)

      const accounts = await getFinanceAccounts(app, authHeaders)
      expect(accounts.length).toBe(1)
      expect(accounts[0].value).toBe('350.00')
      expect(accounts[0].referenceNumber).toBe(`OC-${incidentData.id}`)
    })
  })

  // =============================================
  // END-TO-END WORKFLOW
  // =============================================

  describe('End-to-end workflow: Incident with costs', () => {
    it('should create incident, auto-create account, mark account as paid', async () => {
      // 1. Create incident with cost
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        createIncidentPayload({
          value: '1500.00',
          description: 'Danos ao veiculo',
        }),
        { headers: authHeaders }
      )
      expect(incidentResponse.status).toBe(200)
      const incidentData = await getJsonResponse<any>(incidentResponse)

      // 2. Verify finance account was auto-created
      const accounts = await getFinanceAccounts(app, authHeaders)
      expect(accounts.length).toBe(1)
      const accountId = accounts[0].id

      // 3. Mark finance account as paid
      const paidResponse = await (await import('../../helpers/test-app')).testPatch(
        app,
        `/api/v1/financeiro/contas/${accountId}/pagar`,
        undefined,
        { headers: authHeaders }
      )
      expect(paidResponse.status).toBe(200)
      const paidBody = await getJsonResponse<any>(paidResponse)
      expect(paidBody.data.status).toBe('Pago')

      // 4. Verify the incident still exists and is independent of the account
      const getIncident = await testGet(app, `/api/v1/ocorrencias/${incidentData.data.id}`, {
        headers: authHeaders,
      })
      expect(getIncident.status).toBe(200)
      const incidentFinal = await getJsonResponse<any>(getIncident)
      expect(incidentFinal.data.id).toBe(incidentData.data.id)
    })
  })
})
