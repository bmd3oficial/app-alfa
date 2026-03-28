import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { CreateContractInput } from '@/enterprise/contracts/domain/contract.repository'
import { DrizzleContractRepository } from '@/enterprise/contracts/infrastructure/repositories/drizzle-contract.repository'
import { users } from '@/shared/infra/database/schema/auth'
import { clients } from '@/shared/infra/database/schema/clients'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../../../helpers/test-db'

describe('DrizzleContractRepository (Integration)', () => {
  let repository: DrizzleContractRepository
  let testUserId: string
  let testClientId: number

  beforeAll(async () => {
    await setupTestDb()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables(['contract_attachments', 'measurements', 'contracts', 'clients'])

    const db = getTestDb()
    repository = new DrizzleContractRepository(db)

    // Create test user per test (survives clean-test-db.ts TRUNCATE between files)
    testUserId = `contract-repo-user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    await db.insert(users).values({
      id: testUserId,
      name: 'Contract Repo Test User',
      email: `contract-repo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@test.com`,
      emailVerified: true,
    })

    // Create test client (per test since clients table is cleaned)
    const clientResult = await db
      .insert(clients)
      .values({
        razaoSocial: 'Test Client LTDA',
        cnpj: `12.345.678/0001-${String(Date.now()).slice(-2)}`,
        status: 'Ativo',
      })
      .returning()
    testClientId = clientResult[0].id
  })

  function createValidContractInput(
    overrides: Partial<CreateContractInput> = {}
  ): CreateContractInput {
    return {
      title: 'Test Contract',
      clientId: testClientId,
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-12-31'),
      userId: testUserId,
      ...overrides,
    }
  }

  describe('create', () => {
    it('should create a contract successfully', async () => {
      const input = createValidContractInput({ title: 'New Contract' })

      const result = await repository.create(input)

      expect(result).toBeDefined()
      expect(result.id).toBeGreaterThan(0)
      expect(result.title).toBe('New Contract')
      expect(result.clientId).toBe(testClientId)
      expect(result.status).toBe('Ativo')
      expect(result.userId).toBe(testUserId)
    })

    it('should create a contract with all optional fields', async () => {
      const input = createValidContractInput({
        title: 'Full Contract',
        contractNumber: 'CTR-2024-001',
        description: 'A complete contract',
        contractType: 'Transporte',
        contractValue: '100000.00',
        monthlyValue: '10000.00',
        unitType: 'TONELADA',
        totalQuantity: '5000.00',
        unitPrice: '20.00',
        pricePerTon: '20.00',
        issRate: '5.00',
        irRate: '1.50',
        localColeta: 'Location A',
        valorDisposicao: '100.00',
        valorCobrado: '200.00',
        valorViagem: '300.00',
        valorKmRodado: '2.50',
        aliquota: '0.10',
        signingDate: new Date('2023-12-15'),
        paymentTerms: '30 dias',
        deliveryTerms: 'FOB',
        billingFrequency: 'Mensal',
        observations: 'Some observations',
        contractConditions: 'Terms and conditions',
        renewalTerms: 'Auto-renewal after 12 months',
        alertDaysBeforeExpiry: 30,
        autoRenewal: true,
        renewalPeriodMonths: 12,
      })

      const result = await repository.create(input)

      expect(result.contractNumber).toBe('CTR-2024-001')
      expect(result.description).toBe('A complete contract')
      expect(result.contractType).toBe('Transporte')
      expect(result.totalQuantity).toBe('5000.00')
      expect(result.autoRenewal).toBe(true)
    })

    it('should create contract with null contractNumber', async () => {
      const input = createValidContractInput({
        contractNumber: undefined, // Explicitly undefined
      })

      const result = await repository.create(input)

      expect(result.contractNumber).toBeNull()
    })
  })

  describe('findById', () => {
    it('should find contract by id', async () => {
      const created = await repository.create(createValidContractInput({ title: 'Find Me' }))

      const result = await repository.findById(created.id)

      expect(result).not.toBeNull()
      expect(result!.id).toBe(created.id)
      expect(result!.title).toBe('Find Me')
    })

    it('should return null when contract not found', async () => {
      const result = await repository.findById(999999)

      expect(result).toBeNull()
    })
  })

  describe('findByIdWithClient', () => {
    it('should find contract with client data', async () => {
      const created = await repository.create(createValidContractInput({ title: 'With Client' }))

      const result = await repository.findByIdWithClient(created.id)

      expect(result).not.toBeNull()
      expect(result!.id).toBe(created.id)
      expect(result!.client).not.toBeNull()
      expect(result!.client!.id).toBe(testClientId)
      expect(result!.client!.razaoSocial).toBe('Test Client LTDA')
    })

    it('should return null when contract not found', async () => {
      const result = await repository.findByIdWithClient(999999)

      expect(result).toBeNull()
    })
  })

  describe('findByContractNumber', () => {
    it('should find contract by contract number', async () => {
      const input = createValidContractInput({ contractNumber: 'CTR-UNIQUE-001' })
      await repository.create(input)

      const result = await repository.findByContractNumber('CTR-UNIQUE-001')

      expect(result).not.toBeNull()
      expect(result!.contractNumber).toBe('CTR-UNIQUE-001')
    })

    it('should return null when contract number not found', async () => {
      const result = await repository.findByContractNumber('NON-EXISTENT')

      expect(result).toBeNull()
    })
  })

  describe('findAll', () => {
    it('should return all contracts', async () => {
      await repository.create(createValidContractInput({ title: 'Contract A' }))
      await repository.create(createValidContractInput({ title: 'Contract B' }))
      await repository.create(createValidContractInput({ title: 'Contract C' }))

      const result = await repository.findAll()

      expect(result).toHaveLength(3)
    })

    it('should return empty array when no contracts exist', async () => {
      const result = await repository.findAll()

      expect(result).toHaveLength(0)
    })

    it('should filter by status', async () => {
      await repository.create(createValidContractInput({ title: 'Active', status: 'Ativo' }))
      await repository.create(createValidContractInput({ title: 'Inactive', status: 'Inativo' }))

      const result = await repository.findAll({ status: 'Ativo' })

      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('Active')
    })

    it('should filter by clientId', async () => {
      // Create another client
      const db = getTestDb()
      const anotherClient = await db
        .insert(clients)
        .values({
          razaoSocial: 'Another Client',
          cnpj: `99.888.777/0001-${String(Date.now()).slice(-2)}`,
          status: 'Ativo',
        })
        .returning()

      await repository.create(createValidContractInput({ title: 'Client 1 Contract' }))
      await repository.create(
        createValidContractInput({ title: 'Client 2 Contract', clientId: anotherClient[0].id })
      )

      const result = await repository.findAll({ clientId: testClientId })

      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('Client 1 Contract')
    })

    it('should filter by search term in title', async () => {
      await repository.create(createValidContractInput({ title: 'Transport Contract' }))
      await repository.create(createValidContractInput({ title: 'Service Agreement' }))

      const result = await repository.findAll({ search: 'transport' })

      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('Transport Contract')
    })

    it('should filter by search term in contractNumber', async () => {
      await repository.create(
        createValidContractInput({ title: 'A', contractNumber: 'CTR-SEARCH-001' })
      )
      await repository.create(
        createValidContractInput({ title: 'B', contractNumber: 'CTR-OTHER-002' })
      )

      const result = await repository.findAll({ search: 'SEARCH' })

      expect(result).toHaveLength(1)
      expect(result[0].contractNumber).toBe('CTR-SEARCH-001')
    })

    it('should apply pagination with limit', async () => {
      await repository.create(createValidContractInput({ title: 'Contract 1' }))
      await repository.create(createValidContractInput({ title: 'Contract 2' }))
      await repository.create(createValidContractInput({ title: 'Contract 3' }))

      const result = await repository.findAll({ limit: 2 })

      expect(result).toHaveLength(2)
    })

    it('should apply pagination with offset', async () => {
      await repository.create(createValidContractInput({ title: 'Contract 1' }))
      await repository.create(createValidContractInput({ title: 'Contract 2' }))
      await repository.create(createValidContractInput({ title: 'Contract 3' }))

      const result = await repository.findAll({ limit: 2, offset: 1 })

      expect(result).toHaveLength(2)
    })

    it('should return contracts with client data', async () => {
      await repository.create(createValidContractInput({ title: 'With Client Data' }))

      const result = await repository.findAll()

      expect(result[0].client).not.toBeNull()
      expect(result[0].client!.razaoSocial).toBe('Test Client LTDA')
    })
  })

  describe('findAllSimple', () => {
    it('should return simplified contract list', async () => {
      await repository.create(
        createValidContractInput({ title: 'Simple Contract', contractNumber: 'CTR-SIMPLE-001' })
      )

      const result = await repository.findAllSimple()

      expect(result).toHaveLength(1)
      expect(result[0]).toEqual({
        id: expect.any(Number),
        contractNumber: 'CTR-SIMPLE-001',
        title: 'Simple Contract',
        clientId: testClientId,
        status: 'Ativo',
      })
    })

    it('should return empty array when no contracts', async () => {
      const result = await repository.findAllSimple()

      expect(result).toHaveLength(0)
    })
  })

  describe('count', () => {
    it('should count all contracts', async () => {
      await repository.create(createValidContractInput({ title: 'Contract 1' }))
      await repository.create(createValidContractInput({ title: 'Contract 2' }))
      await repository.create(createValidContractInput({ title: 'Contract 3' }))

      const result = await repository.count()

      expect(result).toBe(3)
    })

    it('should return 0 when no contracts exist', async () => {
      const result = await repository.count()

      expect(result).toBe(0)
    })

    it('should count with status filter', async () => {
      await repository.create(createValidContractInput({ title: 'Active', status: 'Ativo' }))
      await repository.create(createValidContractInput({ title: 'Inactive', status: 'Inativo' }))

      const result = await repository.count({ status: 'Ativo' })

      expect(result).toBe(1)
    })

    it('should count with search filter', async () => {
      await repository.create(createValidContractInput({ title: 'Transport Contract' }))
      await repository.create(createValidContractInput({ title: 'Service Agreement' }))

      const result = await repository.count({ search: 'transport' })

      expect(result).toBe(1)
    })
  })

  describe('update', () => {
    it('should update contract successfully', async () => {
      const created = await repository.create(createValidContractInput({ title: 'Original Title' }))

      const result = await repository.update(created.id, { title: 'Updated Title' })

      expect(result).not.toBeNull()
      expect(result!.title).toBe('Updated Title')
      expect(result!.id).toBe(created.id)
    })

    it('should return null when contract not found', async () => {
      const result = await repository.update(999999, { title: 'Updated' })

      expect(result).toBeNull()
    })

    it('should update status', async () => {
      const created = await repository.create(createValidContractInput({ status: 'Ativo' }))

      const result = await repository.update(created.id, { status: 'Suspenso' })

      expect(result!.status).toBe('Suspenso')
    })

    it('should update multiple fields at once', async () => {
      const created = await repository.create(createValidContractInput())

      const result = await repository.update(created.id, {
        title: 'New Title',
        description: 'New Description',
        status: 'Inativo',
      })

      expect(result!.title).toBe('New Title')
      expect(result!.description).toBe('New Description')
      expect(result!.status).toBe('Inativo')
    })
  })

  describe('delete', () => {
    it('should delete contract successfully', async () => {
      const created = await repository.create(createValidContractInput({ title: 'To Delete' }))

      const result = await repository.delete(created.id)

      expect(result).toBe(true)

      // Verify it's deleted
      const found = await repository.findById(created.id)
      expect(found).toBeNull()
    })

    it('should return false when contract not found', async () => {
      const result = await repository.delete(999999)

      expect(result).toBe(false)
    })
  })

  describe('getSummary', () => {
    it('should return summary statistics', async () => {
      // Create contracts
      const contract1 = await repository.create(
        createValidContractInput({
          title: 'Active 1',
          status: 'Ativo',
          contractValue: '10000.00',
          totalQuantity: '100.00',
        })
      )
      const contract2 = await repository.create(
        createValidContractInput({
          title: 'Active 2',
          status: 'Ativo',
          contractValue: '20000.00',
          totalQuantity: '200.00',
        })
      )
      await repository.create(createValidContractInput({ title: 'Inactive', status: 'Inativo' }))
      await repository.create(createValidContractInput({ title: 'Suspended', status: 'Suspenso' }))

      // Update consumed quantities (managed separately from creation)
      await repository.updateConsumedQuantity(contract1.id, '25.00')
      await repository.updateConsumedQuantity(contract2.id, '50.00')

      const result = await repository.getSummary()

      expect(result.total).toBe(4)
      expect(result.active).toBe(2)
      expect(result.inactive).toBe(1)
      expect(result.suspended).toBe(1)
      expect(result.closed).toBe(0)
      expect(result.expired).toBe(0)
      expect(result.totalValue).toBe(30000)
      expect(result.totalQuantity).toBe(300)
      expect(result.consumedQuantity).toBe(75)
    })

    it('should return zeros when no contracts', async () => {
      const result = await repository.getSummary()

      expect(result.total).toBe(0)
      expect(result.active).toBe(0)
      expect(result.totalValue).toBe(0)
    })
  })

  describe('getExpiringContracts', () => {
    it('should return contracts expiring within threshold', async () => {
      const now = new Date()

      // Contract expiring in 15 days
      const expiringContract = createValidContractInput({
        title: 'Expiring Soon',
        status: 'Ativo',
        startDate: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        endDate: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
      })
      await repository.create(expiringContract)

      // Contract expiring in 60 days (outside threshold)
      const laterContract = createValidContractInput({
        title: 'Not Expiring Soon',
        status: 'Ativo',
        startDate: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
        endDate: new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000), // 60 days from now
      })
      await repository.create(laterContract)

      // Inactive contract expiring soon (should not be included)
      const inactiveContract = createValidContractInput({
        title: 'Inactive Expiring',
        status: 'Inativo',
        startDate: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
        endDate: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000), // 10 days from now
      })
      await repository.create(inactiveContract)

      const result = await repository.getExpiringContracts(30)

      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('Expiring Soon')
      expect(result[0].daysRemaining).toBeLessThanOrEqual(15)
      expect(result[0].daysRemaining).toBeGreaterThanOrEqual(14) // Allow for time differences
    })

    it('should return empty array when no expiring contracts', async () => {
      const now = new Date()

      // Contract not expiring soon
      await repository.create(
        createValidContractInput({
          title: 'Far Future',
          status: 'Ativo',
          startDate: now,
          endDate: new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
        })
      )

      const result = await repository.getExpiringContracts(30)

      expect(result).toHaveLength(0)
    })

    it('should include client data in expiring contracts', async () => {
      const now = new Date()
      await repository.create(
        createValidContractInput({
          title: 'Expiring With Client',
          status: 'Ativo',
          startDate: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
          endDate: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
        })
      )

      const result = await repository.getExpiringContracts(30)

      expect(result[0].client).not.toBeNull()
      expect(result[0].client!.razaoSocial).toBe('Test Client LTDA')
    })
  })

  describe('updateConsumedQuantity', () => {
    it('should update consumed quantity', async () => {
      const created = await repository.create(
        createValidContractInput({
          totalQuantity: '1000.00',
          consumedQuantity: '0.00',
        })
      )

      const result = await repository.updateConsumedQuantity(created.id, '250.00')

      expect(result).not.toBeNull()
      expect(result!.consumedQuantity).toBe('250.00')
    })

    it('should return null when contract not found', async () => {
      const result = await repository.updateConsumedQuantity(999999, '100.00')

      expect(result).toBeNull()
    })
  })

  describe('updateProgressPercentage', () => {
    it('should update progress percentage', async () => {
      const created = await repository.create(createValidContractInput())

      const result = await repository.updateProgressPercentage(created.id, 50)

      expect(result).not.toBeNull()
      expect(result!.progressPercentage).toBe(50)
    })

    it('should return null when contract not found', async () => {
      const result = await repository.updateProgressPercentage(999999, 50)

      expect(result).toBeNull()
    })
  })
})
