import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { CreateVehicleData } from '@/enterprise/fleet/domain/vehicle/vehicle.entity'
import { DrizzleVehicleRepository } from '@/enterprise/fleet/infrastructure/repositories/drizzle-vehicle.repository'
import { vehicles } from '@/shared/infra/database/schema/fleet'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../../../helpers/test-db'

describe('DrizzleVehicleRepository (Integration)', () => {
  let repository: DrizzleVehicleRepository
  let counter = 0

  beforeAll(async () => {
    const db = await setupTestDb()
    repository = new DrizzleVehicleRepository(db)
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables(['vehicle_attachments', 'vehicles'])
    counter = 0
  })

  function createValidVehicleInput(overrides: Partial<CreateVehicleData> = {}): CreateVehicleData {
    counter++
    return {
      plate: `VEH-${String(counter).padStart(4, '0')}`,
      chassis: `CHASSIS${Date.now()}${counter}`,
      type: 'Caminhão',
      category: 'Pesado',
      model: 'Volvo FH 540',
      manufactureYear: 2020,
      modelYear: 2021,
      ipvaStatus: 'Em dia',
      ipvaValidUntil: new Date('2026-12-31'),
      anttStatus: 'Em dia',
      anttValidUntil: new Date('2026-12-31'),
      tachographStatus: 'Em dia',
      tachographValidUntil: new Date('2026-12-31'),
      ...overrides,
    }
  }

  describe('create', () => {
    it('should create a vehicle successfully', async () => {
      const input = createValidVehicleInput({ plate: 'ABC-1234' })

      const result = await repository.create(input)

      expect(result).toBeDefined()
      expect(result.id).toBeDefined()
      expect(result.plate).toBe('ABC-1234')
      expect(result.type).toBe('Caminhão')
      expect(result.category).toBe('Pesado')
      expect(result.model).toBe('Volvo FH 540')
      expect(result.manufactureYear).toBe(2020)
      expect(result.modelYear).toBe(2021)
      expect(result.ipvaStatus).toBe('Em dia')
      expect(result.createdAt).toBeInstanceOf(Date)
      expect(result.updatedAt).toBeInstanceOf(Date)
    })

    it('should create a vehicle with minimal fields', async () => {
      const input = createValidVehicleInput({
        plate: 'XYZ-9999',
        ipvaValidUntil: undefined,
        anttValidUntil: undefined,
        tachographValidUntil: undefined,
      })

      const result = await repository.create(input)

      expect(result).toBeDefined()
      expect(result.plate).toBe('XYZ-9999')
      expect(result.ipvaValidUntil).toBeUndefined()
    })

    it('should store document status correctly', async () => {
      const input = createValidVehicleInput({
        ipvaStatus: 'Vencido',
        anttStatus: 'Não possui',
        tachographStatus: 'Em dia',
      })

      const result = await repository.create(input)

      expect(result.ipvaStatus).toBe('Vencido')
      expect(result.anttStatus).toBe('Não possui')
      expect(result.tachographStatus).toBe('Em dia')
    })
  })

  describe('findById', () => {
    it('should find a vehicle by id', async () => {
      const input = createValidVehicleInput({ plate: 'DEF-5678' })
      const created = await repository.create(input)

      const result = await repository.findById(created.id)

      expect(result).toBeDefined()
      expect(result?.id).toBe(created.id)
      expect(result?.plate).toBe('DEF-5678')
    })

    it('should return null if vehicle not found', async () => {
      const result = await repository.findById('999999')

      expect(result).toBeNull()
    })
  })

  describe('findByPlate', () => {
    it('should find a vehicle by plate', async () => {
      const input = createValidVehicleInput({ plate: 'GHI-1111' })
      await repository.create(input)

      const result = await repository.findByPlate('GHI-1111')

      expect(result).toBeDefined()
      expect(result?.plate).toBe('GHI-1111')
    })

    it('should return null if plate not found', async () => {
      const result = await repository.findByPlate('ZZZ-9999')

      expect(result).toBeNull()
    })
  })

  describe('findMany', () => {
    beforeEach(async () => {
      await repository.create(createValidVehicleInput({ type: 'Caminhão', category: 'Pesado' }))
      await repository.create(createValidVehicleInput({ type: 'Van', category: 'Leve' }))
      await repository.create(createValidVehicleInput({ type: 'Caminhão', category: 'Médio' }))
    })

    it('should find all vehicles without filters', async () => {
      const result = await repository.findMany()

      expect(result).toHaveLength(3)
    })

    it('should filter by type', async () => {
      const result = await repository.findMany({ type: 'Caminhão' })

      expect(result).toHaveLength(2)
      expect(result.every((v) => v.type === 'Caminhão')).toBe(true)
    })

    it('should filter by category', async () => {
      const result = await repository.findMany({ category: 'Pesado' })

      expect(result).toHaveLength(1)
      expect(result[0].category).toBe('Pesado')
    })

    it('should respect limit and offset', async () => {
      const result = await repository.findMany({ limit: 2, offset: 1 })

      expect(result).toHaveLength(2)
    })

    it('should exclude deleted vehicles by default', async () => {
      const created = await repository.create(createValidVehicleInput({ plate: 'DEL-0001' }))
      await repository.delete(created.id)

      const result = await repository.findMany()

      expect(result.every((v) => v.plate !== 'DEL-0001')).toBe(true)
    })

    it('should include deleted vehicles when requested', async () => {
      const created = await repository.create(createValidVehicleInput({ plate: 'DEL-0002' }))
      await repository.delete(created.id)

      const result = await repository.findMany({ includeDeleted: true })

      expect(result.some((v) => v.plate === 'DEL-0002')).toBe(true)
    })
  })

  describe('update', () => {
    it('should update vehicle fields', async () => {
      const created = await repository.create(createValidVehicleInput({ plate: 'UPD-1111' }))

      const result = await repository.update(created.id, {
        type: 'Caminhonete',
        manufactureYear: 2022,
      })

      expect(result).toBeDefined()
      expect(result.type).toBe('Caminhonete')
      expect(result.manufactureYear).toBe(2022)
      expect(result.plate).toBe('UPD-1111') // unchanged
    })

    it('should update document status and validUntil', async () => {
      const created = await repository.create(createValidVehicleInput())

      const newDate = new Date('2027-06-30')
      const result = await repository.update(created.id, {
        ipvaValidUntil: newDate,
        ipvaStatus: 'Vencido',
      })

      expect(result.ipvaValidUntil).toEqual(newDate)
      expect(result.ipvaStatus).toBe('Vencido')
    })
  })

  describe('delete (soft delete)', () => {
    it('should soft delete a vehicle', async () => {
      const created = await repository.create(createValidVehicleInput({ plate: 'DEL-3333' }))

      await repository.delete(created.id)

      const found = await repository.findById(created.id)
      expect(found).toBeDefined()
      expect(found?.deletedAt).toBeInstanceOf(Date)
    })

    it('should exclude soft-deleted vehicles from findMany by default', async () => {
      const created = await repository.create(createValidVehicleInput({ plate: 'DEL-4444' }))
      await repository.delete(created.id)

      const result = await repository.findMany({ includeDeleted: false })

      expect(result.every((v) => v.id !== created.id)).toBe(true)
    })
  })

  describe('findExpiringDocuments', () => {
    it('should find documents expiring in N days', async () => {
      const in29Days = new Date()
      in29Days.setDate(in29Days.getDate() + 29)

      await repository.create(
        createValidVehicleInput({
          plate: 'EXP-0001',
          ipvaValidUntil: in29Days,
        })
      )

      const result = await repository.findExpiringDocuments(30)

      expect(result.length).toBeGreaterThan(0)
      expect(result.some((doc) => doc.vehicle.plate === 'EXP-0001')).toBe(true)
      expect(result.some((doc) => doc.documentType === 'ipva')).toBe(true)
    })

    it('should not include already expired documents', async () => {
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)

      await repository.create(
        createValidVehicleInput({
          plate: 'EXP-0002',
          ipvaValidUntil: yesterday,
        })
      )

      const result = await repository.findExpiringDocuments(30)

      expect(result.every((doc) => doc.vehicle.plate !== 'EXP-0002')).toBe(true)
    })

    it('should include multiple document types per vehicle', async () => {
      const in15Days = new Date()
      in15Days.setDate(in15Days.getDate() + 15)

      await repository.create(
        createValidVehicleInput({
          plate: 'EXP-0003',
          ipvaValidUntil: in15Days,
          anttValidUntil: in15Days,
          tachographValidUntil: in15Days,
        })
      )

      const result = await repository.findExpiringDocuments(30)

      const vehicle003Docs = result.filter((doc) => doc.vehicle.plate === 'EXP-0003')
      expect(vehicle003Docs).toHaveLength(3)
      expect(vehicle003Docs.some((doc) => doc.documentType === 'ipva')).toBe(true)
      expect(vehicle003Docs.some((doc) => doc.documentType === 'antt')).toBe(true)
      expect(vehicle003Docs.some((doc) => doc.documentType === 'tacografo')).toBe(true)
    })
  })

  describe('transaction methods', () => {
    it('should support transactional operations', async () => {
      const db = getTestDb()

      await db.transaction(async (tx) => {
        const input = createValidVehicleInput({ plate: 'TRX-0001' })
        const created = await repository.txCreate(tx as any, input)

        expect(created).toBeDefined()
        expect(created.plate).toBe('TRX-0001')

        const found = await repository.txFindById(tx as any, created.id)
        expect(found).toBeDefined()
        expect(found?.id).toBe(created.id)
      })
    })
  })
})
