/**
 * E2E Tests: Supplier Contracts Endpoints
 *
 * Tests the supplier contract CRUD flow:
 * - GET  /api/v1/suppliers/:id/contracts         - List contracts
 * - POST /api/v1/suppliers/:id/contracts         - Create contract
 * - GET  /api/v1/supplier-contracts/:id          - Get contract by ID
 * - PUT  /api/v1/supplier-contracts/:id          - Update contract
 * - DELETE /api/v1/supplier-contracts/:id        - Delete contract
 *
 * NOTE: E2E tests ONLY cover success scenarios (happy path).
 *
 * AUTH: Uses createTestUserWithPermissions (direct DB) in beforeAll for reliable
 * auth setup without rate limiting or BetterAuth transaction issues.
 * Only supplier tables are cleaned between tests to preserve auth state.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { Elysia } from 'elysia'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import { DrizzleSupplierRepository } from '@/enterprise/suppliers/infrastructure/repositories/drizzle-supplier.repository'
import { DrizzleAccountsQueryAdapter } from '@/enterprise/suppliers/infrastructure/services/drizzle-accounts-query.adapter'
import {
  cleanSpecificTables,
  cleanTables,
  createTestApp,
  createTestUserWithPermissions,
  getAuthHeaders,
  getJsonResponse,
  setupTestDb,
  type TestDatabase,
  teardownTestDb,
  testGet,
  testPost,
  testPut,
  testRequest,
} from '../../../helpers'

describe('Supplier Contracts E2E (Success Paths)', () => {
  let app: Elysia
  let db: TestDatabase
  let authHeaders: Record<string, string>
  let testSupplierId: number

  beforeAll(async () => {
    db = await setupTestDb()
    app = createTestApp()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables([
      'supplier_contract_attachments',
      'supplier_contracts',
      'supplier_attachments',
      'supplier_extra_contacts',
      'suppliers',
    ])
    clearPermissionCache()

    const user = await createTestUserWithPermissions(
      db,
      ['view_suppliers', 'create_suppliers', 'update_suppliers', 'delete_suppliers'],
      {
        email: `e2e-supplier-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@example.com`,
        name: 'E2E Supplier Tester',
      }
    )
    authHeaders = getAuthHeaders(user.token)

    // Create a supplier to use for contract operations
    const accountsQuery = new DrizzleAccountsQueryAdapter(db)
    const supplierRepo = new DrizzleSupplierRepository(db, accountsQuery)
    const supplier = await supplierRepo.create({
      companyName: 'E2E Supplier LTDA',
      tradeName: 'E2E Supplier',
      document: `${Date.now()}`,
      status: 'Ativo',
    })
    testSupplierId = supplier.id
  })

  function createContractPayload(overrides: Record<string, unknown> = {}) {
    return {
      title: 'Contrato E2E',
      startDate: '2026-01-01T00:00:00.000Z',
      endDate: '2026-12-31T00:00:00.000Z',
      ...overrides,
    }
  }

  // =============================================
  // GET /api/v1/suppliers/:id/contracts
  // =============================================

  describe('GET /api/v1/suppliers/:id/contracts - List supplier contracts', () => {
    it('should list contracts for a supplier', async () => {
      // Create two contracts
      await testPost(
        app,
        `/api/v1/suppliers/${testSupplierId}/contracts`,
        createContractPayload({ title: 'Contract A' }),
        { headers: authHeaders }
      )
      await testPost(
        app,
        `/api/v1/suppliers/${testSupplierId}/contracts`,
        createContractPayload({ title: 'Contract B' }),
        { headers: authHeaders }
      )

      const response = await testGet(app, `/api/v1/suppliers/${testSupplierId}/contracts`, {
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data).toHaveLength(2)
      expect(data.total).toBe(2)
    })

    it('should filter contracts by status', async () => {
      await testPost(
        app,
        `/api/v1/suppliers/${testSupplierId}/contracts`,
        createContractPayload({ title: 'Active', status: 'Ativo' }),
        { headers: authHeaders }
      )
      await testPost(
        app,
        `/api/v1/suppliers/${testSupplierId}/contracts`,
        createContractPayload({ title: 'Suspended', status: 'Suspenso' }),
        { headers: authHeaders }
      )

      const response = await testGet(
        app,
        `/api/v1/suppliers/${testSupplierId}/contracts?status=Ativo`,
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data).toHaveLength(1)
      expect(data.data[0].title).toBe('Active')
    })
  })

  // =============================================
  // POST /api/v1/suppliers/:id/contracts
  // =============================================

  describe('POST /api/v1/suppliers/:id/contracts - Create contract', () => {
    it('should create a contract successfully', async () => {
      const response = await testPost(
        app,
        `/api/v1/suppliers/${testSupplierId}/contracts`,
        createContractPayload({
          contractNumber: 'FORN-2026-001',
          description: 'E2E test contract',
          contractValue: '50000.00',
        }),
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.id).toBeDefined()
      expect(data.data.title).toBe('Contrato E2E')
      expect(data.data.contractNumber).toBe('FORN-2026-001')
      expect(data.data.status).toBe('Ativo')
      expect(data.data.supplierId).toBe(testSupplierId)
    })
  })

  // =============================================
  // GET /api/v1/supplier-contracts/:id
  // =============================================

  describe('GET /api/v1/supplier-contracts/:id - Get contract by ID', () => {
    it('should get a contract by ID', async () => {
      const createResponse = await testPost(
        app,
        `/api/v1/suppliers/${testSupplierId}/contracts`,
        createContractPayload({ description: 'Detail test' }),
        { headers: authHeaders }
      )
      const created = await getJsonResponse<any>(createResponse)

      const response = await testGet(app, `/api/v1/supplier-contracts/${created.data.id}`, {
        headers: authHeaders,
      })

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.id).toBe(created.data.id)
      expect(data.data.description).toBe('Detail test')
    })
  })

  // =============================================
  // PUT /api/v1/supplier-contracts/:id
  // =============================================

  describe('PUT /api/v1/supplier-contracts/:id - Update contract', () => {
    it('should update a contract', async () => {
      const createResponse = await testPost(
        app,
        `/api/v1/suppliers/${testSupplierId}/contracts`,
        createContractPayload(),
        { headers: authHeaders }
      )
      const created = await getJsonResponse<any>(createResponse)

      const response = await testPut(
        app,
        `/api/v1/supplier-contracts/${created.data.id}`,
        {
          title: 'Updated Title',
          status: 'Suspenso',
          description: 'Updated description',
        },
        { headers: authHeaders }
      )

      expect(response.status).toBe(200)
      const data = await getJsonResponse<any>(response)
      expect(data.success).toBe(true)
      expect(data.data.title).toBe('Updated Title')
      expect(data.data.status).toBe('Suspenso')
      expect(data.data.description).toBe('Updated description')
    })
  })

  // =============================================
  // DELETE /api/v1/supplier-contracts/:id
  // =============================================

  describe('DELETE /api/v1/supplier-contracts/:id - Delete contract', () => {
    it('should delete a contract', async () => {
      const createResponse = await testPost(
        app,
        `/api/v1/suppliers/${testSupplierId}/contracts`,
        createContractPayload(),
        { headers: authHeaders }
      )
      const created = await getJsonResponse<any>(createResponse)

      const deleteResponse = await testRequest(
        app,
        'DELETE',
        `/api/v1/supplier-contracts/${created.data.id}`,
        { headers: authHeaders }
      )

      expect(deleteResponse.status).toBe(200)
      const deleteData = await getJsonResponse<any>(deleteResponse)
      expect(deleteData.success).toBe(true)

      // Verify it's gone
      const getResponse = await testGet(app, `/api/v1/supplier-contracts/${created.data.id}`, {
        headers: authHeaders,
      })
      expect(getResponse.ok).toBe(false)
    })
  })

  // =============================================
  // FULL LIFECYCLE
  // =============================================

  describe('Full lifecycle: Create -> Get -> Update -> Delete', () => {
    it('should complete the full contract lifecycle', async () => {
      // 1. Create
      const createResponse = await testPost(
        app,
        `/api/v1/suppliers/${testSupplierId}/contracts`,
        createContractPayload({
          contractNumber: 'LIFECYCLE-001',
          description: 'Lifecycle test',
        }),
        { headers: authHeaders }
      )
      expect(createResponse.status).toBe(200)
      const created = await getJsonResponse<any>(createResponse)
      expect(created.data.status).toBe('Ativo')

      const contractId = created.data.id

      // 2. Get
      const getResponse = await testGet(app, `/api/v1/supplier-contracts/${contractId}`, {
        headers: authHeaders,
      })
      expect(getResponse.status).toBe(200)
      const fetched = await getJsonResponse<any>(getResponse)
      expect(fetched.data.contractNumber).toBe('LIFECYCLE-001')

      // 3. Update
      const updateResponse = await testPut(
        app,
        `/api/v1/supplier-contracts/${contractId}`,
        { status: 'Encerrado', description: 'Contract completed' },
        { headers: authHeaders }
      )
      expect(updateResponse.status).toBe(200)
      const updated = await getJsonResponse<any>(updateResponse)
      expect(updated.data.status).toBe('Encerrado')
      expect(updated.data.description).toBe('Contract completed')

      // 4. List (should appear in supplier's contracts)
      const listResponse = await testGet(app, `/api/v1/suppliers/${testSupplierId}/contracts`, {
        headers: authHeaders,
      })
      expect(listResponse.status).toBe(200)
      const listed = await getJsonResponse<any>(listResponse)
      expect(listed.data).toHaveLength(1)
      expect(listed.data[0].id).toBe(contractId)

      // 5. Delete
      const deleteResponse = await testRequest(
        app,
        'DELETE',
        `/api/v1/supplier-contracts/${contractId}`,
        { headers: authHeaders }
      )
      expect(deleteResponse.status).toBe(200)

      // 6. Verify empty list
      const emptyListResponse = await testGet(
        app,
        `/api/v1/suppliers/${testSupplierId}/contracts`,
        { headers: authHeaders }
      )
      const emptyList = await getJsonResponse<any>(emptyListResponse)
      expect(emptyList.data).toHaveLength(0)
    })
  })
})
