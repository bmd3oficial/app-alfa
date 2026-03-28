import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import { DrizzleVehicleCommentRepository } from '@/enterprise/fleet/infrastructure/repositories/drizzle-vehicle-comment.repository'
import type { Database } from '@/shared/infra/database/connection'
import { users } from '@/shared/infra/database/schema/auth'
import { vehicles } from '@/shared/infra/database/schema/fleet'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../../../helpers/test-db'

describe('DrizzleVehicleCommentRepository (Integration)', () => {
  let db: Database
  let repository: DrizzleVehicleCommentRepository
  let vehicleId: number
  let userId: string

  beforeAll(async () => {
    db = await setupTestDb()
    repository = new DrizzleVehicleCommentRepository(db)
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables([
      'comments',
      'vehicle_attachments',
      'vehicles',
      'sessions',
      'auth_accounts',
      'user_permission_groups',
      'users',
    ])

    // Create a user for FK constraint
    const [user] = await db
      .insert(users)
      .values({
        id: `test-user-${Date.now()}`,
        name: 'Test User',
        email: `test-${Date.now()}@example.com`,
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning({ id: users.id })
    userId = user!.id

    // Create a vehicle for FK constraint
    const [vehicle] = await db
      .insert(vehicles)
      .values({
        tipo: 'Caminhão',
        categoria: 'Pesado',
        modelo: 'Volvo FH',
        placa: `VEH-${Date.now()}`,
        chassi: `CHASSIS${Date.now()}`,
        renavam: `REN${Date.now()}`,
        statusIpva: 'Pago',
      })
      .returning({ id: vehicles.id })
    vehicleId = vehicle!.id
  })

  describe('create', () => {
    it('should create a vehicle comment', async () => {
      const result = await repository.create({
        text: 'Test comment for vehicle',
        vehicleId,
        userId,
      })

      expect(result).toBeDefined()
      expect(result.id).toBeDefined()
      expect(result.text).toBe('Test comment for vehicle')
      expect(result.vehicleId).toBe(vehicleId)
      expect(result.userId).toBe(userId)
      expect(result.createdAt).toBeInstanceOf(Date)
      expect(result.updatedAt).toBeInstanceOf(Date)
    })
  })

  describe('findByVehicleId', () => {
    it('should list comments for a vehicle', async () => {
      await repository.create({ text: 'First comment', vehicleId, userId })
      await repository.create({ text: 'Second comment', vehicleId, userId })

      const result = await repository.findByVehicleId({
        vehicleId,
        limit: 10,
        offset: 0,
      })

      expect(result.comments).toHaveLength(2)
      expect(result.total).toBe(2)
      // Should be ordered by createdAt DESC
      expect(result.comments[0]!.text).toBe('Second comment')
      expect(result.comments[1]!.text).toBe('First comment')
    })

    it('should return empty for vehicle with no comments', async () => {
      const result = await repository.findByVehicleId({
        vehicleId: 99999,
        limit: 10,
        offset: 0,
      })

      expect(result.comments).toHaveLength(0)
      expect(result.total).toBe(0)
    })

    it('should paginate results', async () => {
      await repository.create({ text: 'Comment 1', vehicleId, userId })
      await repository.create({ text: 'Comment 2', vehicleId, userId })
      await repository.create({ text: 'Comment 3', vehicleId, userId })

      const result = await repository.findByVehicleId({
        vehicleId,
        limit: 2,
        offset: 0,
      })

      expect(result.comments).toHaveLength(2)
      expect(result.total).toBe(3)
    })
  })
})
