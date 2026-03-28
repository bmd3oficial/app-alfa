import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { CreateOperationInput } from '@/enterprise/operations/domain/operation.repository'
import { DrizzleOperationRepository } from '@/enterprise/operations/infrastructure/repositories/drizzle-operation.repository'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../../../helpers/test-db'

describe('DrizzleOperationRepository (Integration)', () => {
  let repository: DrizzleOperationRepository

  beforeAll(async () => {
    await setupTestDb()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables(['operations'])
    // Recreate repository each test to ensure clean state
    const db = getTestDb()
    repository = new DrizzleOperationRepository(db)
  })

  function createValidInput(overrides: Partial<CreateOperationInput> = {}): CreateOperationInput {
    return {
      title: `Transporte ${Date.now()}`,
      description: 'Carga de materiais',
      plannedDate: new Date('2026-04-01T08:00:00Z'),
      route: 'SP-RJ via Dutra',
      origin: 'Sao Paulo',
      destination: 'Rio de Janeiro',
      notes: 'Cuidado com carga fragil',
      ...overrides,
    }
  }

  describe('create', () => {
    it('should create an operation with default Planejada status', async () => {
      const input = createValidInput({ title: 'Op Teste Criar' })

      const result = await repository.create(input)

      expect(result).toBeDefined()
      expect(result.id).toBeDefined()
      expect(result.title).toBe('Op Teste Criar')
      expect(result.status).toBe('Planejada')
      expect(result.description).toBe('Carga de materiais')
      expect(result.route).toBe('SP-RJ via Dutra')
      expect(result.origin).toBe('Sao Paulo')
      expect(result.destination).toBe('Rio de Janeiro')
      expect(result.startedAt).toBeNull()
      expect(result.completedAt).toBeNull()
      expect(result.cancelledAt).toBeNull()
      expect(result.createdAt).toBeInstanceOf(Date)
      expect(result.updatedAt).toBeInstanceOf(Date)
    })

    it('should create an operation with minimal fields', async () => {
      const input: CreateOperationInput = {
        title: 'Op Minima',
        plannedDate: new Date('2026-04-01T08:00:00Z'),
      }

      const result = await repository.create(input)

      expect(result.title).toBe('Op Minima')
      expect(result.description).toBeNull()
      expect(result.route).toBeNull()
      expect(result.driverId).toBeNull()
      expect(result.vehicleId).toBeNull()
    })
  })

  describe('findById', () => {
    it('should find an operation by id', async () => {
      const created = await repository.create(createValidInput({ title: 'Op Find' }))

      const result = await repository.findById(created.id)

      expect(result).toBeDefined()
      expect(result?.id).toBe(created.id)
      expect(result?.title).toBe('Op Find')
    })

    it('should return null if not found', async () => {
      const result = await repository.findById(999999)
      expect(result).toBeNull()
    })
  })

  describe('findAll', () => {
    it('should return all operations', async () => {
      await repository.create(createValidInput({ title: 'Op A' }))
      await repository.create(createValidInput({ title: 'Op B' }))

      const result = await repository.findAll()

      expect(result.length).toBe(2)
    })

    it('should filter by status', async () => {
      await repository.create(createValidInput({ title: 'Op Planejada' }))
      const op2 = await repository.create(createValidInput({ title: 'Op Em Andamento' }))
      await repository.updateStatus(op2.id, 'Em Andamento', { startedAt: new Date() })

      const result = await repository.findAll({ status: 'Em Andamento' })

      expect(result.length).toBe(1)
      expect(result[0]?.title).toBe('Op Em Andamento')
    })

    it('should search by title', async () => {
      await repository.create(createValidInput({ title: 'Transporte Especial' }))
      await repository.create(createValidInput({ title: 'Coleta Regular' }))

      const result = await repository.findAll({ search: 'Especial' })

      expect(result.length).toBe(1)
      expect(result[0]?.title).toBe('Transporte Especial')
    })

    it('should paginate results', async () => {
      for (let i = 0; i < 5; i++) {
        await repository.create(createValidInput({ title: `Op ${i}` }))
      }

      const page1 = await repository.findAll({ limit: 2, offset: 0 })
      const page2 = await repository.findAll({ limit: 2, offset: 2 })

      expect(page1.length).toBe(2)
      expect(page2.length).toBe(2)
    })
  })

  describe('count', () => {
    it('should count all operations', async () => {
      await repository.create(createValidInput({ title: 'Op Count 1' }))
      await repository.create(createValidInput({ title: 'Op Count 2' }))

      const result = await repository.count()

      expect(result).toBe(2)
    })

    it('should count with filter', async () => {
      await repository.create(createValidInput({ title: 'Op Count A' }))
      await repository.create(createValidInput({ title: 'Op Count B' }))

      const result = await repository.count({ search: 'Count A' })

      expect(result).toBe(1)
    })
  })

  describe('update', () => {
    it('should update operation fields', async () => {
      const created = await repository.create(createValidInput({ title: 'Original' }))

      const result = await repository.update(created.id, {
        title: 'Updated',
        description: 'Nova descricao',
      })

      expect(result?.title).toBe('Updated')
      expect(result?.description).toBe('Nova descricao')
    })

    it('should return null when updating non-existent operation', async () => {
      const result = await repository.update(999999, { title: 'Nope' })
      expect(result).toBeNull()
    })
  })

  describe('updateStatus', () => {
    it('should update status to Em Andamento with startedAt', async () => {
      const created = await repository.create(createValidInput())
      const now = new Date()

      const result = await repository.updateStatus(created.id, 'Em Andamento', {
        startedAt: now,
      })

      expect(result?.status).toBe('Em Andamento')
      expect(result?.startedAt).toBeInstanceOf(Date)
    })

    it('should update status to Concluída with completedAt', async () => {
      const created = await repository.create(createValidInput())
      await repository.updateStatus(created.id, 'Em Andamento', { startedAt: new Date() })
      const now = new Date()

      const result = await repository.updateStatus(created.id, 'Concluída', {
        completedAt: now,
      })

      expect(result?.status).toBe('Concluída')
      expect(result?.completedAt).toBeInstanceOf(Date)
    })

    it('should update status to Cancelada with reason', async () => {
      const created = await repository.create(createValidInput())

      const result = await repository.updateStatus(created.id, 'Cancelada', {
        cancelledAt: new Date(),
        cancellationReason: 'Motivo teste',
      })

      expect(result?.status).toBe('Cancelada')
      expect(result?.cancellationReason).toBe('Motivo teste')
    })
  })

  describe('delete', () => {
    it('should delete an existing operation', async () => {
      const created = await repository.create(createValidInput())

      const deleted = await repository.delete(created.id)
      expect(deleted).toBe(true)

      const found = await repository.findById(created.id)
      expect(found).toBeNull()
    })

    it('should return false when deleting non-existent operation', async () => {
      const result = await repository.delete(999999)
      expect(result).toBe(false)
    })
  })
})
