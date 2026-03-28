/**
 * Finance <-> Incidents Cross-BC Integration Tests
 *
 * Tests the critical integration where creating an incident with value > 0
 * automatically creates a Finance account (payable) via domain event.
 *
 * This is the most important cross-BC test as it validates the event-driven
 * architecture works correctly between Incidents and Finance bounded contexts.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { Elysia } from 'elysia'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import { createTestUserWithPermissions, getAuthHeaders } from '../helpers/auth.helper'
import { createTestApp, getJsonResponse, testGet, testPost } from '../helpers/test-app'
import { cleanSpecificTables, getTestDb, setupTestDb, teardownTestDb } from '../helpers/test-db'

// Helper to wait for async event processing
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Poll the accounts endpoint until the expected account appears or timeout is reached.
 * Replaces fragile fixed-delay sleeps for async event processing.
 */
async function waitForAccount(
  app: Elysia,
  headers: Record<string, string>,
  referenceNumber: string,
  timeoutMs = 2000,
  intervalMs = 100
): Promise<any[]> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const response = await testGet(app, '/api/v1/financeiro/contas?limit=100', { headers })
    if (response.status === 200) {
      const body = await getJsonResponse<any>(response)
      const allAccounts = body.data || []
      const matched = allAccounts.filter((acc: any) => acc.referenceNumber === referenceNumber)
      if (matched.length > 0) return matched
    }
    await sleep(intervalMs)
  }
  return [] // Timeout: no matching account found
}

describe('Finance <-> Incidents Integration (Extended Scenarios)', () => {
  let app: Elysia
  let authHeaders: Record<string, string>
  let userId: string

  beforeAll(async () => {
    const db = await setupTestDb()
    app = createTestApp()

    const user = await createTestUserWithPermissions(db, [
      'view_incidents',
      'create_incidents',
      'view_finance',
      'create_finance',
    ])
    authHeaders = getAuthHeaders(user.token)
    userId = user.id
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
  })

  describe('Auto-account creation on incident creation', () => {
    it('should create Finance account when incident value > 0', async () => {
      // 1. Create incident with value > 0
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        {
          incidentType: 'Acidente',
          driver: 'Motorista Teste',
          location: 'Rodovia Dutra km 200',
          date: '2026-02-13',
          time: '14:30',
          description: 'Colisao lateral',
          value: '500.00',
        },
        { headers: authHeaders }
      )

      expect(incidentResponse.status).toBe(200)
      const incidentData = await getJsonResponse<any>(incidentResponse)
      expect(incidentData.success).toBe(true)
      const incidentId = incidentData.data.id

      // 2. Wait for event processing (poll until account appears)
      const autoCreatedAccounts = await waitForAccount(app, authHeaders, `OC-${incidentId}`)

      expect(autoCreatedAccounts.length).toBeGreaterThanOrEqual(1)

      const account = autoCreatedAccounts[0]
      expect(account.value).toBe('500.00')
      expect(account.accountType).toBe('pagar')
      expect(account.transactionType).toBe('Custo Operacional')
      expect(account.responsible).toBe('Motorista Teste')
      expect(account.provider).toContain('Acidente')
      expect(account.referenceNumber).toBe(`OC-${incidentId}`)
    })

    it('should NOT create account when incident value is 0', async () => {
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        {
          incidentType: 'Infração Leve',
          driver: 'Motorista B',
          location: 'Centro SP',
          date: '2026-02-13',
          time: '10:00',
          value: '0',
        },
        { headers: authHeaders }
      )

      expect(incidentResponse.status).toBe(200)
      const incidentData = await getJsonResponse<any>(incidentResponse)
      const incidentId = incidentData.data.id

      // Wait for potential event processing
      await sleep(300)

      // Verify no Finance account was created
      const accountsResponse = await testGet(app, '/api/v1/financeiro/contas', {
        headers: authHeaders,
      })

      expect(accountsResponse.status).toBe(200)
      const accountsBody = await getJsonResponse<any>(accountsResponse)
      const allAccounts = accountsBody.data || []

      const autoCreated = allAccounts.filter(
        (acc: any) => acc.referenceNumber === `OC-${incidentId}`
      )
      expect(autoCreated.length).toBe(0)
    })

    it('should NOT create account when incident value is null', async () => {
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        {
          incidentType: 'Advertência',
          driver: 'Motorista C',
          location: 'Garagem',
          date: '2026-02-13',
          time: '08:00',
          // value omitted (null)
        },
        { headers: authHeaders }
      )

      expect(incidentResponse.status).toBe(200)
      const incidentData = await getJsonResponse<any>(incidentResponse)
      const incidentId = incidentData.data.id

      await sleep(300)

      const accountsResponse = await testGet(app, '/api/v1/financeiro/contas', {
        headers: authHeaders,
      })
      expect(accountsResponse.status).toBe(200)
      const accountsBody = await getJsonResponse<any>(accountsResponse)
      const allAccounts = accountsBody.data || []

      const autoCreated = allAccounts.filter(
        (acc: any) => acc.referenceNumber === `OC-${incidentId}`
      )
      expect(autoCreated.length).toBe(0)
    })

    it('should create account with correct due date (30 days from now)', async () => {
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        {
          incidentType: 'Dano ao veículo',
          driver: 'Motorista D',
          location: 'Estrada',
          date: '2026-02-13',
          time: '16:00',
          value: '1500.00',
        },
        { headers: authHeaders }
      )

      expect(incidentResponse.status).toBe(200)
      const incidentData = await getJsonResponse<any>(incidentResponse)
      const incidentId = incidentData.data.id

      const matchedAccounts = await waitForAccount(app, authHeaders, `OC-${incidentId}`)
      expect(matchedAccounts.length).toBeGreaterThanOrEqual(1)

      const account = matchedAccounts[0]

      // Due date should be approximately 30 days from now
      const dueDate = new Date(account.dueDate)
      const now = new Date()
      const diffDays = Math.round((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      expect(diffDays).toBeGreaterThanOrEqual(29)
      expect(diffDays).toBeLessThanOrEqual(31)
    })

    it('should set account status to Pendente', async () => {
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        {
          incidentType: 'Multa',
          driver: 'Motorista E',
          location: 'Via expressa',
          date: '2026-02-13',
          time: '12:00',
          value: '250.00',
        },
        { headers: authHeaders }
      )

      const incidentData = await getJsonResponse<any>(incidentResponse)
      const incidentId = incidentData.data.id

      const matchedAccounts = await waitForAccount(app, authHeaders, `OC-${incidentId}`)
      expect(matchedAccounts.length).toBeGreaterThanOrEqual(1)

      const account = matchedAccounts[0]
      expect(account.status).toBe('Pendente')
    })
  })

  describe('Incident creation resilience', () => {
    it('should create incident even if value is a negative string (no account created)', async () => {
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias',
        {
          incidentType: 'Crédito',
          driver: 'Motorista F',
          location: 'Sede',
          date: '2026-02-13',
          time: '09:00',
          value: '-100.00',
        },
        { headers: authHeaders }
      )

      expect(incidentResponse.status).toBe(200)
      const incidentData = await getJsonResponse<any>(incidentResponse)
      const incidentId = incidentData.data.id

      await sleep(300)

      // No account should be created for negative values
      const accountsResponse = await testGet(app, '/api/v1/financeiro/contas', {
        headers: authHeaders,
      })
      const accountsBody = await getJsonResponse<any>(accountsResponse)
      const allAccounts = accountsBody.data || []

      const autoCreated = allAccounts.filter(
        (acc: any) => acc.referenceNumber === `OC-${incidentId}`
      )
      expect(autoCreated.length).toBe(0)
    })
  })

  describe('Concurrent incident creation', () => {
    it('should handle multiple concurrent incidents without race conditions', async () => {
      // Create 5 incidents concurrently, each with value > 0
      const promises = Array.from({ length: 5 }, (_, i) =>
        testPost(
          app,
          '/api/v1/ocorrencias',
          {
            incidentType: `Tipo ${i + 1}`,
            driver: `Motorista ${i + 1}`,
            location: `Local ${i + 1}`,
            date: '2026-02-13',
            time: '10:00',
            value: `${(i + 1) * 100}.00`,
          },
          { headers: authHeaders }
        )
      )

      const responses = await Promise.all(promises)

      // All incidents should be created successfully
      for (const response of responses) {
        expect(response.status).toBe(200)
      }

      // Wait for all event handlers to process (poll until all 5 accounts appear)
      const deadline = Date.now() + 3000
      let autoCreated: any[] = []
      while (Date.now() < deadline) {
        const accountsResponse = await testGet(app, '/api/v1/financeiro/contas?limit=100', {
          headers: authHeaders,
        })
        if (accountsResponse.status === 200) {
          const accountsBody = await getJsonResponse<any>(accountsResponse)
          const allAccounts = accountsBody.data || []
          autoCreated = allAccounts.filter(
            (acc: any) => acc.referenceNumber && acc.referenceNumber.startsWith('OC-')
          )
          if (autoCreated.length >= 5) break
        }
        await sleep(100)
      }
      expect(autoCreated.length).toBe(5)
    })
  })

  describe('Legacy endpoint compatibility', () => {
    it('should create incident via legacy /criar endpoint and still trigger Finance account', async () => {
      const incidentResponse = await testPost(
        app,
        '/api/v1/ocorrencias/criar',
        {
          incidentType: 'Acidente via Legacy',
          driver: 'Motorista Legacy',
          location: 'Rodovia',
          date: '2026-02-13',
          time: '15:00',
          value: '300.00',
        },
        { headers: authHeaders }
      )

      expect(incidentResponse.status).toBe(200)
      const incidentData = await getJsonResponse<any>(incidentResponse)
      // Legacy endpoint returns data directly (no success wrapper)
      const incidentId = incidentData.data?.id || incidentData.id

      const autoCreated = await waitForAccount(app, authHeaders, `OC-${incidentId}`)
      expect(autoCreated.length).toBeGreaterThanOrEqual(1)
    })
  })
})
