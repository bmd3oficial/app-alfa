import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { Elysia } from 'elysia'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import { createTestUserWithPermissions, getAuthHeaders } from '../../../helpers/auth.helper'
import {
  createTestApp,
  getJsonResponse,
  testGet,
  testPatch,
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

describe('Finance E2E (Success Paths)', () => {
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
      'installments',
      'transaction_attachments',
      'transactions',
      'account_categories',
      'cost_centers',
      'bank_accounts',
      'payment_methods',
    ])
    clearPermissionCache()

    const db = getTestDb()
    const user = await createTestUserWithPermissions(db, [
      'view_finance',
      'create_finance',
      'update_finance',
      'delete_finance',
    ])
    authHeaders = getAuthHeaders(user.token)
  })

  // Helper to create a valid account payload
  function createAccountPayload(overrides: Record<string, unknown> = {}) {
    return {
      transactionType: 'Custo Operacional',
      responsible: 'Joao Silva',
      value: '1500.00',
      dueDate: '2026-04-15T00:00:00.000Z',
      provider: 'Fornecedor ABC',
      accountType: 'pagar' as const,
      description: 'Pagamento servico transporte',
      category: 'Operacional',
      ...overrides,
    }
  }

  // =============================================
  // ACCOUNTS CRUD
  // =============================================

  describe('POST /api/v1/financeiro/contas - Create Account', () => {
    it('should create a payable account successfully', async () => {
      const response = await testPost(app, '/api/v1/financeiro/contas', createAccountPayload(), {
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(body.data.id).toBeDefined()
      expect(body.data.transactionType).toBe('Custo Operacional')
      expect(body.data.responsible).toBe('Joao Silva')
      expect(body.data.value).toBe('1500.00')
      expect(body.data.accountType).toBe('pagar')
      expect(body.data.status).toBe('Pendente')
    })

    it('should create a receivable account', async () => {
      const response = await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload({ accountType: 'receber', provider: 'Cliente XYZ' }),
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(body.data.accountType).toBe('receber')
      expect(body.data.provider).toBe('Cliente XYZ')
    })
  })

  describe('GET /api/v1/financeiro/contas - List Accounts', () => {
    it('should list accounts with pagination', async () => {
      // Create 3 accounts
      const r1 = await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload({ description: 'Acc 1' }),
        { headers: authHeaders }
      )
      expect(r1.status).toBe(200)
      const r2 = await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload({ description: 'Acc 2' }),
        { headers: authHeaders }
      )
      expect(r2.status).toBe(200)
      const r3 = await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload({ description: 'Acc 3' }),
        { headers: authHeaders }
      )
      expect(r3.status).toBe(200)

      const response = await testGet(app, '/api/v1/financeiro/contas', { headers: authHeaders })

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(Array.isArray(body.data)).toBe(true)
      expect(body.data.length).toBe(3)
    })

    it('should filter accounts by account_type', async () => {
      await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload({ accountType: 'pagar' }),
        { headers: authHeaders }
      )
      await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload({ accountType: 'receber' }),
        { headers: authHeaders }
      )

      const response = await testGet(app, '/api/v1/financeiro/contas?account_type=pagar', {
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(Array.isArray(body.data)).toBe(true)
      expect(body.data.length).toBe(1)
      expect(body.data[0].accountType).toBe('pagar')
    })
  })

  describe('GET /api/v1/financeiro/contas/:id - Get Account', () => {
    it('should get an account by ID', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload({ description: 'Conta Detalhe' }),
        { headers: authHeaders }
      )
      const created = await getJsonResponse<any>(createResponse)

      const response = await testGet(app, `/api/v1/financeiro/contas/${created.data.id}`, {
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(body.data.id).toBe(created.data.id)
      expect(body.data.description).toBe('Conta Detalhe')
    })
  })

  describe('PUT /api/v1/financeiro/contas/:id - Update Account', () => {
    it('should update an account', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload(),
        { headers: authHeaders }
      )
      const created = await getJsonResponse<any>(createResponse)

      const response = await testPut(
        app,
        `/api/v1/financeiro/contas/${created.data.id}`,
        { description: 'Descricao atualizada', value: '2000.00' },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(body.data.description).toBe('Descricao atualizada')
      expect(body.data.value).toBe('2000.00')
    })
  })

  describe('DELETE /api/v1/financeiro/contas/:id - Delete Account', () => {
    it('should delete an account', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload(),
        { headers: authHeaders }
      )
      const created = await getJsonResponse<any>(createResponse)

      const deleteResponse = await testRequest(
        app,
        'DELETE',
        `/api/v1/financeiro/contas/${created.data.id}`,
        { headers: authHeaders }
      )

      expect(deleteResponse.status).toBe(200)
      const deleteData = await getJsonResponse<any>(deleteResponse)
      expect(deleteData.success).toBe(true)
      expect(deleteData.message).toBe('Account deleted successfully')

      // Verify it's gone (may be 404 or 500 depending on error handler boundary)
      const getResponse = await testGet(app, `/api/v1/financeiro/contas/${created.data.id}`, {
        headers: authHeaders,
      })
      expect(getResponse.ok).toBe(false)
    })
  })

  // =============================================
  // MARK AS PAID
  // =============================================

  describe('PATCH /api/v1/financeiro/contas/:id/pagar - Mark as Paid', () => {
    it('should mark an account as paid', async () => {
      const createResponse = await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload(),
        { headers: authHeaders }
      )
      const created = await getJsonResponse<any>(createResponse)

      const response = await testPatch(
        app,
        `/api/v1/financeiro/contas/${created.data.id}/pagar`,
        undefined,
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(body.data.status).toBe('Pago')
      expect(body.data.paidAt).toBeDefined()
    })
  })

  // =============================================
  // BULK ACTIONS
  // =============================================

  describe('POST /api/v1/financeiro/contas/bulk-action - Bulk Actions', () => {
    it('should bulk mark accounts as paid', async () => {
      const r1 = await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload({ description: 'Bulk 1' }),
        { headers: authHeaders }
      )
      const r2 = await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload({ description: 'Bulk 2' }),
        { headers: authHeaders }
      )
      const a1 = await getJsonResponse<any>(r1)
      const a2 = await getJsonResponse<any>(r2)

      const response = await testPost(
        app,
        '/api/v1/financeiro/contas/bulk-action',
        { action: 'mark_paid', account_ids: [a1.data.id, a2.data.id] },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      // BulkActionAccountsUseCase returns { message, count }
      expect(body.data.count).toBe(2)
      expect(body.data.message).toContain('2')
    })
  })

  // =============================================
  // SUMMARY
  // =============================================

  describe('GET /api/v1/financeiro/resumo - Financial Summary', () => {
    it('should return financial summary', async () => {
      await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload({ value: '1000.00', accountType: 'pagar' }),
        { headers: authHeaders }
      )
      await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload({ value: '2000.00', accountType: 'receber' }),
        { headers: authHeaders }
      )

      const response = await testGet(app, '/api/v1/financeiro/resumo', { headers: authHeaders })

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(body.data).toBeDefined()
      // Summary returns { pending, overdue, dueToday, paid?, received? }
      expect(body.data.pending).toBeDefined()
      expect(body.data.pending.count).toBeGreaterThanOrEqual(0)
      expect(body.data.pending.total).toBeDefined()
      expect(body.data.overdue).toBeDefined()
      expect(body.data.dueToday).toBeDefined()
    })
  })

  // =============================================
  // SUMMARY ALIAS
  // =============================================

  describe('GET /api/v1/financeiro/summary - Financial Summary (English alias)', () => {
    it('should return financial summary via alias route', async () => {
      const response = await testGet(app, '/api/v1/financeiro/summary', { headers: authHeaders })

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(body.data).toBeDefined()
      expect(body.data.pending).toBeDefined()
    })
  })

  // =============================================
  // OVERDUE ACCOUNTS
  // =============================================

  describe('GET /api/v1/financeiro/contas/vencidas - Overdue Accounts', () => {
    it('should list overdue accounts', async () => {
      // Create an account with past due date
      await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload({ dueDate: '2024-01-01T00:00:00.000Z' }),
        { headers: authHeaders }
      )

      const response = await testGet(app, '/api/v1/financeiro/contas/vencidas', {
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(Array.isArray(body.data)).toBe(true)
    })
  })

  // =============================================
  // ACCOUNTS BY STATUS
  // =============================================

  describe('GET /api/v1/financeiro/contas/status/:status - Accounts by Status', () => {
    it('should list accounts by status', async () => {
      await testPost(app, '/api/v1/financeiro/contas', createAccountPayload(), {
        headers: authHeaders,
      })

      const response = await testGet(app, '/api/v1/financeiro/contas/status/Pendente', {
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(Array.isArray(body.data)).toBe(true)
    })
  })

  // =============================================
  // FULL LIFECYCLE
  // =============================================

  describe('Full lifecycle: Create -> Update -> Mark Paid -> Verify', () => {
    it('should complete the full account lifecycle', async () => {
      // 1. Create
      const createResponse = await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload({ description: 'Lifecycle Test' }),
        { headers: authHeaders }
      )
      expect(createResponse.status).toBe(200)
      const created = await getJsonResponse<any>(createResponse)
      expect(created.data.status).toBe('Pendente')

      // 2. Update
      const updateResponse = await testPut(
        app,
        `/api/v1/financeiro/contas/${created.data.id}`,
        { value: '3000.00' },
        { headers: authHeaders }
      )
      expect(updateResponse.status).toBe(200)
      const updated = await getJsonResponse<any>(updateResponse)
      expect(updated.data.value).toBe('3000.00')

      // 3. Mark as Paid
      const paidResponse = await testPatch(
        app,
        `/api/v1/financeiro/contas/${created.data.id}/pagar`,
        undefined,
        { headers: authHeaders }
      )
      expect(paidResponse.status).toBe(200)
      const paid = await getJsonResponse<any>(paidResponse)
      expect(paid.data.status).toBe('Pago')

      // 4. Verify final state
      const getResponse = await testGet(app, `/api/v1/financeiro/contas/${created.data.id}`, {
        headers: authHeaders,
      })
      expect(getResponse.status).toBe(200)
      const final = await getJsonResponse<any>(getResponse)
      expect(final.data.status).toBe('Pago')
      expect(final.data.value).toBe('3000.00')
    })
  })

  // =============================================
  // ALIAS ROUTES: transaction-types, cost-centers, bank-accounts
  // =============================================

  describe('English alias routes', () => {
    it('GET /api/v1/financeiro/transaction-types should list categories', async () => {
      const response = await testGet(app, '/api/v1/financeiro/transaction-types', {
        headers: authHeaders,
      })
      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(Array.isArray(body.data)).toBe(true)
    })

    it('GET /api/v1/financeiro/cost-centers should list cost centers', async () => {
      const response = await testGet(app, '/api/v1/financeiro/cost-centers', {
        headers: authHeaders,
      })
      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(Array.isArray(body.data)).toBe(true)
    })

    it('GET /api/v1/financeiro/bank-accounts should list bank accounts', async () => {
      const response = await testGet(app, '/api/v1/financeiro/bank-accounts', {
        headers: authHeaders,
      })
      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(Array.isArray(body.data)).toBe(true)
    })
  })

  // =============================================
  // DATE ALIAS: from/to -> start_date/end_date
  // =============================================

  describe('Date filter aliases (from/to)', () => {
    it('should accept from/to as aliases for start_date/end_date', async () => {
      await testPost(
        app,
        '/api/v1/financeiro/contas',
        createAccountPayload({ dueDate: '2026-03-01T00:00:00.000Z' }),
        { headers: authHeaders }
      )

      const response = await testGet(
        app,
        '/api/v1/financeiro/contas?from=2026-01-01&to=2026-12-31',
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const body = await getJsonResponse<any>(response)
      expect(body.success).toBe(true)
      expect(Array.isArray(body.data)).toBe(true)
    })
  })
})
