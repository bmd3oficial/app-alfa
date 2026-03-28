import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type {
  CreateVehicleAttachmentInput,
  ListVehicleAttachmentsOptions,
  VehicleAttachment,
} from '@/enterprise/fleet/domain/vehicle/vehicle-attachment.entity'
import type { Database } from '@/shared/infra/database/connection'
import { DrizzleAttachmentRepository } from '@/shared/infra/database/drizzle-attachment.repository'
import { vehicleAttachments, vehicles } from '@/shared/infra/database/schema/fleet'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../../../helpers/test-db'

describe('DrizzleVehicleAttachmentRepository (Integration)', () => {
  let db: Database
  let repository: DrizzleAttachmentRepository<
    VehicleAttachment,
    CreateVehicleAttachmentInput,
    ListVehicleAttachmentsOptions
  >
  let vehicleId: number

  beforeAll(async () => {
    db = await setupTestDb()
    repository = new DrizzleAttachmentRepository<
      VehicleAttachment,
      CreateVehicleAttachmentInput,
      ListVehicleAttachmentsOptions
    >(db, {
      table: vehicleAttachments,
      idColumn: vehicleAttachments.id,
      ownerIdColumn: vehicleAttachments.vehicleId,
      uploadedAtColumn: vehicleAttachments.uploadedAt,
      getOwnerId: (options) => options.vehicleId,
      toInsertValues: (input) => ({
        vehicleId: input.vehicleId,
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
    await cleanSpecificTables(['vehicle_attachments', 'vehicles'])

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
    it('should create a vehicle attachment', async () => {
      const result = await repository.create({
        vehicleId,
        filename: 'test-uuid.pdf',
        originalFilename: 'document.pdf',
        filePath: '/uploads/vehicles/test-uuid.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      })

      expect(result).toBeDefined()
      expect(result.id).toBeDefined()
      expect(result.vehicleId).toBe(vehicleId)
      expect(result.filename).toBe('test-uuid.pdf')
      expect(result.originalFilename).toBe('document.pdf')
      expect(result.filePath).toBe('/uploads/vehicles/test-uuid.pdf')
      expect(result.fileSize).toBe(1024)
      expect(result.contentType).toBe('application/pdf')
      expect(result.uploadedAt).toBeInstanceOf(Date)
    })
  })

  describe('findById', () => {
    it('should find an attachment by id', async () => {
      const created = await repository.create({
        vehicleId,
        filename: 'test.pdf',
        originalFilename: 'test.pdf',
        filePath: '/uploads/vehicles/test.pdf',
        fileSize: 512,
        contentType: 'application/pdf',
      })

      const result = await repository.findById(created.id)

      expect(result).not.toBeNull()
      expect(result!.id).toBe(created.id)
      expect(result!.vehicleId).toBe(vehicleId)
    })

    it('should return null for non-existent id', async () => {
      const result = await repository.findById(99999)
      expect(result).toBeNull()
    })
  })

  describe('findByOwner', () => {
    it('should list attachments for a vehicle with pagination', async () => {
      await repository.create({
        vehicleId,
        filename: 'file1.pdf',
        originalFilename: 'file1.pdf',
        filePath: '/uploads/vehicles/file1.pdf',
        fileSize: 100,
        contentType: 'application/pdf',
      })
      await repository.create({
        vehicleId,
        filename: 'file2.pdf',
        originalFilename: 'file2.pdf',
        filePath: '/uploads/vehicles/file2.pdf',
        fileSize: 200,
        contentType: 'application/pdf',
      })

      const result = await repository.findByOwner({
        vehicleId,
        limit: 10,
        offset: 0,
      })

      expect(result.attachments).toHaveLength(2)
      expect(result.total).toBe(2)
    })

    it('should return empty for vehicle with no attachments', async () => {
      const result = await repository.findByOwner({
        vehicleId: 99999,
        limit: 10,
        offset: 0,
      })

      expect(result.attachments).toHaveLength(0)
      expect(result.total).toBe(0)
    })
  })

  describe('countByOwner', () => {
    it('should count attachments for a vehicle', async () => {
      await repository.create({
        vehicleId,
        filename: 'file1.pdf',
        originalFilename: 'file1.pdf',
        filePath: '/uploads/vehicles/file1.pdf',
        fileSize: 100,
        contentType: 'application/pdf',
      })

      const count = await repository.countByOwner(vehicleId)
      expect(count).toBe(1)
    })
  })

  describe('delete', () => {
    it('should delete an attachment', async () => {
      const created = await repository.create({
        vehicleId,
        filename: 'delete-me.pdf',
        originalFilename: 'delete-me.pdf',
        filePath: '/uploads/vehicles/delete-me.pdf',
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
