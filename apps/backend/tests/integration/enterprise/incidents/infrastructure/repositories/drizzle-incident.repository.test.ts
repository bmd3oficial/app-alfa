import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { CreateIncidentInput } from '@/enterprise/incidents/domain/incident.entity'
import { DrizzleIncidentRepository } from '@/enterprise/incidents/infrastructure/repositories/drizzle-incident.repository'
import { createTestUserInDb } from '../../../../../helpers/auth.helper'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../../../helpers/test-db'

describe('DrizzleIncidentRepository (Integration)', () => {
  let repository: DrizzleIncidentRepository
  let testUserId: string

  beforeAll(async () => {
    await setupTestDb()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables(['incident_attachments', 'incidents'])
    // Create test user per test (survives clean-test-db.ts TRUNCATE between files)
    const db = getTestDb()
    repository = new DrizzleIncidentRepository(db)
    const user = await createTestUserInDb(db)
    testUserId = user.id
  })

  function createValidInput(overrides: Partial<CreateIncidentInput> = {}): CreateIncidentInput {
    return {
      incidentType: 'Acidente',
      driver: 'Carlos Motorista',
      location: 'BR-101 km 42',
      cidade: 'Florianopolis',
      estado: 'SC',
      date: '2026-03-15',
      time: '14:30',
      description: 'Colisao no acostamento',
      userId: testUserId,
      ...overrides,
    }
  }

  describe('create', () => {
    it('should create an incident with default Pendente status', async () => {
      const input = createValidInput()

      const result = await repository.create(input)

      expect(result).toBeDefined()
      expect(result.id).toBeDefined()
      expect(result.incidentType).toBe('Acidente')
      expect(result.driver).toBe('Carlos Motorista')
      expect(result.location).toBe('BR-101 km 42')
      expect(result.status).toBe('Pendente')
      expect(result.createdAt).toBeInstanceOf(Date)
      expect(result.updatedAt).toBeInstanceOf(Date)
    })

    it('should create an incident with a value', async () => {
      const result = await repository.create(createValidInput({ value: '500.00' }))

      expect(result.value).toBe('500.00')
    })

    it('should create an incident with null optional fields', async () => {
      const result = await repository.create(
        createValidInput({
          customIncidentType: null,
          cidade: null,
          cep: null,
          estado: null,
          description: null,
          value: null,
        })
      )

      expect(result.customIncidentType).toBeNull()
      expect(result.cidade).toBeNull()
      expect(result.description).toBeNull()
      expect(result.value).toBeNull()
    })
  })

  describe('findById', () => {
    it('should find an incident by ID', async () => {
      const created = await repository.create(createValidInput())

      const result = await repository.findById(created.id)

      expect(result).toBeDefined()
      expect(result!.id).toBe(created.id)
      expect(result!.incidentType).toBe('Acidente')
    })

    it('should return null for non-existent ID', async () => {
      const result = await repository.findById(99999)
      expect(result).toBeNull()
    })
  })

  describe('findAll', () => {
    it('should list all incidents ordered by createdAt desc', async () => {
      await repository.create(createValidInput({ driver: 'First' }))
      await repository.create(createValidInput({ driver: 'Second' }))

      const result = await repository.findAll()

      expect(result.length).toBe(2)
      // Most recent first
      expect(result[0].driver).toBe('Second')
      expect(result[1].driver).toBe('First')
    })

    it('should search incidents by driver name', async () => {
      await repository.create(createValidInput({ driver: 'Joao Especial' }))
      await repository.create(createValidInput({ driver: 'Maria Normal' }))

      const result = await repository.findAll({ search: 'Especial' })

      expect(result.length).toBe(1)
      expect(result[0].driver).toBe('Joao Especial')
    })

    it('should search incidents by incident type', async () => {
      await repository.create(createValidInput({ incidentType: 'Furto' }))
      await repository.create(createValidInput({ incidentType: 'Acidente' }))

      const result = await repository.findAll({ search: 'Furto' })

      expect(result.length).toBe(1)
      expect(result[0].incidentType).toBe('Furto')
    })

    it('should paginate results', async () => {
      for (let i = 0; i < 5; i++) {
        await repository.create(createValidInput({ driver: `Driver ${i}` }))
      }

      const result = await repository.findAll({ limit: 2, offset: 1 })

      expect(result.length).toBe(2)
    })
  })

  describe('update', () => {
    it('should update incident fields', async () => {
      const created = await repository.create(createValidInput())

      const result = await repository.update(created.id, {
        description: 'Updated description',
        status: 'Em andamento',
      })

      expect(result).toBeDefined()
      expect(result!.description).toBe('Updated description')
      expect(result!.status).toBe('Em andamento')
    })

    it('should return null for non-existent ID', async () => {
      const result = await repository.update(99999, { description: 'test' })
      expect(result).toBeNull()
    })
  })

  describe('delete', () => {
    it('should delete an incident', async () => {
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

  describe('deleteByIds', () => {
    it('should bulk delete incidents', async () => {
      const a = await repository.create(createValidInput({ driver: 'A' }))
      const b = await repository.create(createValidInput({ driver: 'B' }))
      await repository.create(createValidInput({ driver: 'C' }))

      const deletedCount = await repository.deleteByIds([a.id, b.id])

      expect(deletedCount).toBe(2)

      const remaining = await repository.findAll()
      expect(remaining.length).toBe(1)
      expect(remaining[0].driver).toBe('C')
    })

    it('should return 0 for empty array', async () => {
      const result = await repository.deleteByIds([])
      expect(result).toBe(0)
    })
  })
})
