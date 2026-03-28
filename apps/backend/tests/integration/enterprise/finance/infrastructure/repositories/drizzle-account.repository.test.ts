import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { CreateAccountInput } from '@/enterprise/finance/domain/account.repository'
import { DrizzleAccountRepository } from '@/enterprise/finance/infrastructure/repositories/drizzle-account.repository'
import { createTestUserInDb } from '../../../../../helpers/auth.helper'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../../../helpers/test-db'

describe('DrizzleAccountRepository (Integration)', () => {
  let repository: DrizzleAccountRepository
  let testUserId: string

  beforeAll(async () => {
    await setupTestDb()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables(['account_attachments', 'accounts'])

    const db = getTestDb()
    repository = new DrizzleAccountRepository(db)

    // Create test user per test (survives clean-test-db.ts TRUNCATE between files)
    const user = await createTestUserInDb(db)
    testUserId = user.id
  })

  function createValidInput(overrides: Partial<CreateAccountInput> = {}): CreateAccountInput {
    return {
      transactionType: 'Custo Operacional',
      responsible: 'Joao Silva',
      value: '1500.00',
      dueDate: new Date('2026-04-15T00:00:00.000Z'),
      provider: 'Fornecedor ABC',
      accountType: 'pagar',
      description: 'Pagamento servico transporte',
      category: 'Operacional',
      userId: testUserId,
      ...overrides,
    }
  }

  describe('create', () => {
    it('should create an account with default Pendente status', async () => {
      const input = createValidInput()

      const result = await repository.create(input)

      expect(result).toBeDefined()
      expect(result.id).toBeDefined()
      expect(result.transactionType).toBe('Custo Operacional')
      expect(result.responsible).toBe('Joao Silva')
      expect(result.value).toBe('1500.00')
      expect(result.accountType).toBe('pagar')
      expect(result.status).toBe('Pendente')
      expect(result.createdAt).toBeInstanceOf(Date)
    })

    it('should create a receivable account', async () => {
      const result = await repository.create(
        createValidInput({
          accountType: 'receber',
          provider: 'Cliente XYZ',
        })
      )

      expect(result.accountType).toBe('receber')
      expect(result.provider).toBe('Cliente XYZ')
    })
  })

  describe('findById', () => {
    it('should find an account by ID', async () => {
      const created = await repository.create(createValidInput())

      const result = await repository.findById(created.id)

      expect(result).toBeDefined()
      expect(result!.id).toBe(created.id)
      expect(result!.transactionType).toBe('Custo Operacional')
    })

    it('should return null for non-existent ID', async () => {
      const result = await repository.findById(99999)
      expect(result).toBeNull()
    })
  })

  describe('findAll', () => {
    it('should list all accounts', async () => {
      await repository.create(createValidInput({ description: 'Account 1' }))
      await repository.create(createValidInput({ description: 'Account 2' }))
      await repository.create(createValidInput({ description: 'Account 3' }))

      const result = await repository.findAll({})

      expect(result.length).toBe(3)
    })

    it('should filter by account type', async () => {
      await repository.create(createValidInput({ accountType: 'pagar' }))
      await repository.create(createValidInput({ accountType: 'receber' }))

      const result = await repository.findAll({ accountType: 'pagar' })

      expect(result.length).toBe(1)
      expect(result[0].accountType).toBe('pagar')
    })

    it('should filter by status', async () => {
      await repository.create(createValidInput({ status: 'Pendente' }))
      await repository.create(createValidInput({ status: 'Pago' }))

      const result = await repository.findAll({ status: 'Pendente' })

      expect(result.length).toBe(1)
      expect(result[0].status).toBe('Pendente')
    })

    it('should paginate results', async () => {
      for (let i = 0; i < 5; i++) {
        await repository.create(createValidInput({ description: `Account ${i}` }))
      }

      const result = await repository.findAll({ limit: 2, skip: 1 })

      expect(result.length).toBe(2)
    })
  })

  describe('update', () => {
    it('should update account fields', async () => {
      const created = await repository.create(createValidInput())

      const result = await repository.update(created.id, {
        description: 'Updated description',
        value: '2000.00',
      })

      expect(result).toBeDefined()
      expect(result!.description).toBe('Updated description')
      expect(result!.value).toBe('2000.00')
    })

    it('should return null for non-existent ID', async () => {
      const result = await repository.update(99999, { description: 'test' })
      expect(result).toBeNull()
    })
  })

  describe('delete', () => {
    it('should delete an account', async () => {
      const created = await repository.create(createValidInput())

      const deleted = await repository.delete(created.id)
      expect(deleted).toBe(true)

      const found = await repository.findById(created.id)
      expect(found).toBeNull()
    })

    it('should return false for non-existent ID', async () => {
      const result = await repository.delete(99999)
      expect(result).toBe(false)
    })
  })

  describe('markAsPaid', () => {
    it('should mark an account as paid', async () => {
      const created = await repository.create(createValidInput())

      const result = await repository.markAsPaid(created.id)

      expect(result).toBeDefined()
      expect(result!.status).toBe('Pago')
      expect(result!.paidAt).toBeInstanceOf(Date)
    })

    it('should return null for non-existent ID', async () => {
      const result = await repository.markAsPaid(99999)
      expect(result).toBeNull()
    })
  })

  describe('bulkMarkAsPaid', () => {
    it('should bulk mark accounts as paid', async () => {
      const a = await repository.create(createValidInput({ description: 'A' }))
      const b = await repository.create(createValidInput({ description: 'B' }))

      const count = await repository.bulkMarkAsPaid([a.id, b.id])

      expect(count).toBe(2)

      const updatedA = await repository.findById(a.id)
      const updatedB = await repository.findById(b.id)
      expect(updatedA!.status).toBe('Pago')
      expect(updatedB!.status).toBe('Pago')
    })
  })

  describe('bulkDelete', () => {
    it('should bulk delete accounts', async () => {
      const a = await repository.create(createValidInput({ description: 'A' }))
      const b = await repository.create(createValidInput({ description: 'B' }))
      await repository.create(createValidInput({ description: 'C' }))

      const count = await repository.bulkDelete([a.id, b.id])

      expect(count).toBe(2)

      const remaining = await repository.findAll({})
      expect(remaining.length).toBe(1)
      expect(remaining[0].description).toBe('C')
    })
  })

  describe('findOverdue', () => {
    it('should find overdue accounts', async () => {
      // Create one overdue and one future account
      await repository.create(
        createValidInput({
          dueDate: new Date('2024-01-01'),
          description: 'Overdue',
        })
      )
      await repository.create(
        createValidInput({
          dueDate: new Date('2027-12-31'),
          description: 'Future',
        })
      )

      const result = await repository.findOverdue()

      expect(result.length).toBe(1)
      expect(result[0].description).toBe('Overdue')
    })
  })

  describe('findByStatus', () => {
    it('should find accounts by status', async () => {
      await repository.create(createValidInput({ status: 'Pendente' }))
      const paid = await repository.create(createValidInput())
      await repository.markAsPaid(paid.id)

      const pendingAccounts = await repository.findByStatus('Pendente')
      const paidAccounts = await repository.findByStatus('Pago')

      expect(pendingAccounts.length).toBe(1)
      expect(paidAccounts.length).toBe(1)
    })
  })
})
