import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import { DrizzleDriverCommentRepository } from '@/enterprise/fleet/infrastructure/repositories/drizzle-driver-comment.repository'
import type { Database } from '@/shared/infra/database/connection'
import { users } from '@/shared/infra/database/schema/auth'
import { drivers } from '@/shared/infra/database/schema/fleet'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../../../helpers/test-db'

describe('DrizzleDriverCommentRepository (Integration)', () => {
  let db: Database
  let repository: DrizzleDriverCommentRepository
  let driverId: number
  let userId: string

  beforeAll(async () => {
    db = await setupTestDb()
    repository = new DrizzleDriverCommentRepository(db)
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables([
      'comments',
      'driver_attachments',
      'drivers',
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

    // Create a driver for FK constraint
    const [driver] = await db
      .insert(drivers)
      .values({
        nome: 'Test Driver',
        cpf: `CPF${Date.now()}`,
        email: `driver-${Date.now()}@example.com`,
        password: 'hashed-password',
        telefone: '11999999999',
        rua: 'Rua Teste',
        cnh: 'E',
        numCnh: `CNH${Date.now()}`,
        laudoToxicologico: 'Aprovado',
        mopp: 'Sim',
      })
      .returning({ id: drivers.id })
    driverId = driver!.id
  })

  describe('create', () => {
    it('should create a driver comment', async () => {
      const result = await repository.create({
        text: 'Test comment for driver',
        driverId,
        userId,
      })

      expect(result).toBeDefined()
      expect(result.id).toBeDefined()
      expect(result.text).toBe('Test comment for driver')
      expect(result.driverId).toBe(driverId)
      expect(result.userId).toBe(userId)
      expect(result.createdAt).toBeInstanceOf(Date)
      expect(result.updatedAt).toBeInstanceOf(Date)
    })
  })

  describe('findByDriverId', () => {
    it('should list comments for a driver', async () => {
      await repository.create({ text: 'First comment', driverId, userId })
      await repository.create({ text: 'Second comment', driverId, userId })

      const result = await repository.findByDriverId({
        driverId,
        limit: 10,
        offset: 0,
      })

      expect(result.comments).toHaveLength(2)
      expect(result.total).toBe(2)
      // Should be ordered by createdAt DESC
      expect(result.comments[0]!.text).toBe('Second comment')
      expect(result.comments[1]!.text).toBe('First comment')
    })

    it('should return empty for driver with no comments', async () => {
      const result = await repository.findByDriverId({
        driverId: 99999,
        limit: 10,
        offset: 0,
      })

      expect(result.comments).toHaveLength(0)
      expect(result.total).toBe(0)
    })

    it('should paginate results', async () => {
      await repository.create({ text: 'Comment 1', driverId, userId })
      await repository.create({ text: 'Comment 2', driverId, userId })
      await repository.create({ text: 'Comment 3', driverId, userId })

      const result = await repository.findByDriverId({
        driverId,
        limit: 2,
        offset: 0,
      })

      expect(result.comments).toHaveLength(2)
      expect(result.total).toBe(3)
    })
  })
})
