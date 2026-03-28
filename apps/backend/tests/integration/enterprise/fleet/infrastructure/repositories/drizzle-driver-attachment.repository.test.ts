import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type {
  CreateDriverAttachmentInput,
  DriverAttachment,
  ListDriverAttachmentsOptions,
} from '@/enterprise/fleet/domain/driver/driver-attachment.entity'
import type { Database } from '@/shared/infra/database/connection'
import { DrizzleAttachmentRepository } from '@/shared/infra/database/drizzle-attachment.repository'
import { driverAttachments, drivers } from '@/shared/infra/database/schema/fleet'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../../../helpers/test-db'

describe('DrizzleDriverAttachmentRepository (Integration)', () => {
  let db: Database
  let repository: DrizzleAttachmentRepository<
    DriverAttachment,
    CreateDriverAttachmentInput,
    ListDriverAttachmentsOptions
  >
  let driverId: number

  beforeAll(async () => {
    db = await setupTestDb()
    repository = new DrizzleAttachmentRepository<
      DriverAttachment,
      CreateDriverAttachmentInput,
      ListDriverAttachmentsOptions
    >(db, {
      table: driverAttachments,
      idColumn: driverAttachments.id,
      ownerIdColumn: driverAttachments.driverId,
      uploadedAtColumn: driverAttachments.uploadedAt,
      getOwnerId: (options) => options.driverId,
      toInsertValues: (input) => ({
        driverId: input.driverId,
        filename: input.filename,
        originalFilename: input.originalFilename,
        filePath: input.filePath,
        fileSize: input.fileSize,
        contentType: input.contentType,
      }),
    })
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables(['comments', 'driver_attachments', 'drivers'])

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
    it('should create a driver attachment', async () => {
      const result = await repository.create({
        driverId,
        filename: 'test-uuid.pdf',
        originalFilename: 'document.pdf',
        filePath: '/uploads/drivers/test-uuid.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      })

      expect(result).toBeDefined()
      expect(result.id).toBeDefined()
      expect(result.driverId).toBe(driverId)
      expect(result.filename).toBe('test-uuid.pdf')
      expect(result.originalFilename).toBe('document.pdf')
      expect(result.filePath).toBe('/uploads/drivers/test-uuid.pdf')
      expect(result.fileSize).toBe(1024)
      expect(result.contentType).toBe('application/pdf')
      expect(result.uploadedAt).toBeInstanceOf(Date)
    })
  })

  describe('findById', () => {
    it('should find an attachment by id', async () => {
      const created = await repository.create({
        driverId,
        filename: 'test.pdf',
        originalFilename: 'test.pdf',
        filePath: '/uploads/drivers/test.pdf',
        fileSize: 512,
        contentType: 'application/pdf',
      })

      const result = await repository.findById(created.id)

      expect(result).not.toBeNull()
      expect(result!.id).toBe(created.id)
      expect(result!.driverId).toBe(driverId)
    })

    it('should return null for non-existent id', async () => {
      const result = await repository.findById(99999)
      expect(result).toBeNull()
    })
  })

  describe('findByOwner', () => {
    it('should list attachments for a driver with pagination', async () => {
      await repository.create({
        driverId,
        filename: 'file1.pdf',
        originalFilename: 'file1.pdf',
        filePath: '/uploads/drivers/file1.pdf',
        fileSize: 100,
        contentType: 'application/pdf',
      })
      await repository.create({
        driverId,
        filename: 'file2.pdf',
        originalFilename: 'file2.pdf',
        filePath: '/uploads/drivers/file2.pdf',
        fileSize: 200,
        contentType: 'application/pdf',
      })

      const result = await repository.findByOwner({
        driverId,
        limit: 10,
        offset: 0,
      })

      expect(result.attachments).toHaveLength(2)
      expect(result.total).toBe(2)
    })

    it('should return empty for driver with no attachments', async () => {
      const result = await repository.findByOwner({
        driverId: 99999,
        limit: 10,
        offset: 0,
      })

      expect(result.attachments).toHaveLength(0)
      expect(result.total).toBe(0)
    })
  })

  describe('countByOwner', () => {
    it('should count attachments for a driver', async () => {
      await repository.create({
        driverId,
        filename: 'file1.pdf',
        originalFilename: 'file1.pdf',
        filePath: '/uploads/drivers/file1.pdf',
        fileSize: 100,
        contentType: 'application/pdf',
      })

      const count = await repository.countByOwner(driverId)
      expect(count).toBe(1)
    })
  })

  describe('delete', () => {
    it('should delete an attachment', async () => {
      const created = await repository.create({
        driverId,
        filename: 'delete-me.pdf',
        originalFilename: 'delete-me.pdf',
        filePath: '/uploads/drivers/delete-me.pdf',
        fileSize: 100,
        contentType: 'application/pdf',
      })

      const deleted = await repository.delete(created.id)
      expect(deleted).toBe(true)

      const found = await repository.findById(created.id)
      expect(found).toBeNull()
    })

    it('should return false for non-existent id', async () => {
      const deleted = await repository.delete(99999)
      expect(deleted).toBe(false)
    })
  })
})
