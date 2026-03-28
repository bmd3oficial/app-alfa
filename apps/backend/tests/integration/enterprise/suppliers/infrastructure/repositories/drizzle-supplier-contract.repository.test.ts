import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { CreateSupplierContractInput } from '@/enterprise/suppliers/domain/supplier-contract.entity'
import { DrizzleSupplierRepository } from '@/enterprise/suppliers/infrastructure/repositories/drizzle-supplier.repository'
import { DrizzleSupplierContractRepository } from '@/enterprise/suppliers/infrastructure/repositories/drizzle-supplier-contract.repository'
import { DrizzleAccountsQueryAdapter } from '@/enterprise/suppliers/infrastructure/services/drizzle-accounts-query.adapter'
import type { Database } from '@/shared/infra/database/connection'
import { cleanSpecificTables, setupTestDb, teardownTestDb } from '../../../../../helpers/test-db'

describe('DrizzleSupplierContractRepository (Integration)', () => {
  let contractRepository: DrizzleSupplierContractRepository
  let supplierRepository: DrizzleSupplierRepository
  let testSupplierId: number

  beforeAll(async () => {
    const db = await setupTestDb()
    contractRepository = new DrizzleSupplierContractRepository(db as unknown as Database)
    const accountsQuery = new DrizzleAccountsQueryAdapter(db as unknown as Database)
    supplierRepository = new DrizzleSupplierRepository(db as unknown as Database, accountsQuery)
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    // Clean only the tables we use, in FK-safe order
    await cleanSpecificTables([
      'supplier_contract_attachments',
      'supplier_contracts',
      'supplier_attachments',
      'supplier_extra_contacts',
      'suppliers',
    ])
    // Create a supplier to use as FK reference
    const supplier = await supplierRepository.create({
      companyName: 'Fornecedor Teste LTDA',
      tradeName: 'Fornecedor Teste',
      document: `${Date.now()}`,
      status: 'Ativo',
    })
    testSupplierId = supplier.id
  })

  function createValidInput(
    overrides: Partial<CreateSupplierContractInput> = {}
  ): CreateSupplierContractInput {
    return {
      supplierId: testSupplierId,
      title: 'Contrato de transporte',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-12-31'),
      ...overrides,
    }
  }

  describe('create', () => {
    it('should create a contract with default status Ativo', async () => {
      const result = await contractRepository.create(createValidInput())

      expect(result).toBeDefined()
      expect(result.id).toBeDefined()
      expect(result.supplierId).toBe(testSupplierId)
      expect(result.title).toBe('Contrato de transporte')
      expect(result.status).toBe('Ativo')
      expect(result.consumedQuantity).toBe('0.00')
      expect(result.progressPercentage).toBe(0)
      expect(result.createdAt).toBeInstanceOf(Date)
      expect(result.updatedAt).toBeInstanceOf(Date)
    })

    it('should create a contract with all optional fields', async () => {
      const result = await contractRepository.create(
        createValidInput({
          contractNumber: 'FORN-2026-001',
          description: 'Descricao completa',
          contractType: 'Servico',
          contractValue: '50000.00',
          monthlyValue: '5000.00',
          unitType: 'km',
          totalQuantity: '1000.00',
          status: 'Suspenso',
          paymentTerms: '30 dias',
          deliveryTerms: 'Entrega semanal',
          observations: 'Observacao de teste',
        })
      )

      expect(result.contractNumber).toBe('FORN-2026-001')
      expect(result.description).toBe('Descricao completa')
      expect(result.contractType).toBe('Servico')
      expect(result.contractValue).toBe('50000.00')
      expect(result.monthlyValue).toBe('5000.00')
      expect(result.unitType).toBe('km')
      expect(result.totalQuantity).toBe('1000.00')
      expect(result.status).toBe('Suspenso')
      expect(result.paymentTerms).toBe('30 dias')
      expect(result.deliveryTerms).toBe('Entrega semanal')
      expect(result.observations).toBe('Observacao de teste')
    })

    it('should create a contract with null optional fields', async () => {
      const result = await contractRepository.create(
        createValidInput({
          contractNumber: null,
          description: null,
          observations: null,
        })
      )

      expect(result.contractNumber).toBeNull()
      expect(result.description).toBeNull()
      expect(result.observations).toBeNull()
    })
  })

  describe('findById', () => {
    it('should find a contract by ID', async () => {
      const created = await contractRepository.create(createValidInput())

      const result = await contractRepository.findById(created.id)

      expect(result).not.toBeNull()
      expect(result!.id).toBe(created.id)
      expect(result!.title).toBe('Contrato de transporte')
    })

    it('should return null for non-existent ID', async () => {
      const result = await contractRepository.findById(99999)
      expect(result).toBeNull()
    })
  })

  describe('findBySupplier', () => {
    it('should find contracts by supplier ID', async () => {
      await contractRepository.create(createValidInput({ title: 'Contrato A' }))
      await contractRepository.create(createValidInput({ title: 'Contrato B' }))

      const result = await contractRepository.findBySupplier(testSupplierId)

      expect(result.contracts).toHaveLength(2)
      expect(result.total).toBe(2)
    })

    it('should return empty for supplier with no contracts', async () => {
      const result = await contractRepository.findBySupplier(99999)

      expect(result.contracts).toHaveLength(0)
      expect(result.total).toBe(0)
    })
  })

  describe('findAll', () => {
    it('should list all contracts ordered by createdAt desc', async () => {
      await contractRepository.create(createValidInput({ title: 'First' }))
      // Small delay to ensure different timestamps
      await new Promise((r) => setTimeout(r, 10))
      await contractRepository.create(createValidInput({ title: 'Second' }))

      const result = await contractRepository.findAll()

      expect(result.contracts).toHaveLength(2)
      expect(result.total).toBe(2)
      // Most recent first
      expect(result.contracts[0].title).toBe('Second')
      expect(result.contracts[1].title).toBe('First')
    })

    it('should filter by status', async () => {
      await contractRepository.create(createValidInput({ title: 'Active', status: 'Ativo' }))
      await contractRepository.create(createValidInput({ title: 'Inactive', status: 'Inativo' }))

      const result = await contractRepository.findAll({ status: 'Ativo' })

      expect(result.contracts).toHaveLength(1)
      expect(result.contracts[0].title).toBe('Active')
      expect(result.total).toBe(1)
    })

    it('should filter by supplierId', async () => {
      await contractRepository.create(createValidInput({ title: 'For our supplier' }))

      const result = await contractRepository.findAll({ supplierId: testSupplierId })

      expect(result.contracts).toHaveLength(1)
      expect(result.contracts[0].title).toBe('For our supplier')
    })

    it('should paginate results', async () => {
      for (let i = 0; i < 5; i++) {
        await contractRepository.create(createValidInput({ title: `Contract ${i}` }))
      }

      const result = await contractRepository.findAll({ limit: 2, offset: 1 })

      expect(result.contracts).toHaveLength(2)
      expect(result.total).toBe(5)
    })
  })

  describe('count', () => {
    it('should count all contracts', async () => {
      await contractRepository.create(createValidInput())
      await contractRepository.create(createValidInput())

      const result = await contractRepository.count()

      expect(result).toBe(2)
    })

    it('should count contracts filtered by status', async () => {
      await contractRepository.create(createValidInput({ status: 'Ativo' }))
      await contractRepository.create(createValidInput({ status: 'Ativo' }))
      await contractRepository.create(createValidInput({ status: 'Encerrado' }))

      const result = await contractRepository.count({ status: 'Ativo' })

      expect(result).toBe(2)
    })
  })

  describe('update', () => {
    it('should update contract fields', async () => {
      const created = await contractRepository.create(createValidInput())

      const result = await contractRepository.update(created.id, {
        title: 'Titulo atualizado',
        status: 'Suspenso',
        description: 'Nova descricao',
      })

      expect(result).not.toBeNull()
      expect(result!.title).toBe('Titulo atualizado')
      expect(result!.status).toBe('Suspenso')
      expect(result!.description).toBe('Nova descricao')
    })

    it('should return the existing contract when no fields to update', async () => {
      const created = await contractRepository.create(createValidInput())

      const result = await contractRepository.update(created.id, {})

      expect(result).not.toBeNull()
      expect(result!.id).toBe(created.id)
    })

    it('should return null for non-existent ID', async () => {
      const result = await contractRepository.update(99999, { title: 'test' })
      expect(result).toBeNull()
    })
  })

  describe('delete', () => {
    it('should delete a contract', async () => {
      const created = await contractRepository.create(createValidInput())

      const deleted = await contractRepository.delete(created.id)
      expect(deleted).toBe(true)

      const found = await contractRepository.findById(created.id)
      expect(found).toBeNull()
    })

    it('should return false for non-existent ID', async () => {
      const result = await contractRepository.delete(99999)
      expect(result).toBe(false)
    })
  })
})
