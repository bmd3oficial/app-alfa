/**
 * Integration Tests: DrizzleSupplierAttachmentRepository
 *
 * Tests the DrizzleSupplierAttachmentRepository against a real PostgreSQL database.
 * Covers all CRUD operations and transactional methods.
 *
 * These tests require a running PostgreSQL database.
 * Set TEST_DATABASE_URL or DATABASE_URL environment variable.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type {
  CreateSupplierAttachmentInput,
  ListSupplierAttachmentsOptions,
  SupplierAttachment,
} from '@/enterprise/suppliers/domain/supplier-attachment.entity'
import { DrizzleAttachmentRepository } from '@/shared/infra/database/drizzle-attachment.repository'
import { supplierAttachments, suppliers } from '@/shared/infra/database/schema/suppliers'
import {
  cleanSpecificTables,
  setupTestDb,
  type TestDatabase,
  teardownTestDb,
} from '../../helpers/test-db'

describe('DrizzleSupplierAttachmentRepository (Integration)', () => {
  let db: TestDatabase
  let repository: DrizzleAttachmentRepository<
    SupplierAttachment,
    CreateSupplierAttachmentInput,
    ListSupplierAttachmentsOptions
  >
  let testSupplierId: number

  beforeAll(async () => {
    db = await setupTestDb()
    repository = new DrizzleAttachmentRepository<
      SupplierAttachment,
      CreateSupplierAttachmentInput,
      ListSupplierAttachmentsOptions
    >(db, {
      table: supplierAttachments,
      idColumn: supplierAttachments.id,
      ownerIdColumn: supplierAttachments.supplierId,
      uploadedAtColumn: supplierAttachments.uploadedAt,
      getOwnerId: (options) => options.supplierId,
      toInsertValues: (input) => ({
        supplierId: input.supplierId,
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
    await cleanSpecificTables(['supplier_attachments', 'supplier_extra_contacts', 'suppliers'])

    // Create a test supplier for FK constraint
    const [supplier] = await db
      .insert(suppliers)
      .values({
        razaoSocial: 'Test Supplier',
        documento: `${Date.now()}`, // Unique document
        status: 'Ativo',
      })
      .returning()
    testSupplierId = supplier.id
  })

  // ==========================================================================
  // findById
  // ==========================================================================
  describe('findById', () => {
    it('should return attachment when it exists', async () => {
      // Arrange
      const input: CreateSupplierAttachmentInput = {
        supplierId: testSupplierId,
        filename: 'uuid-file.pdf',
        originalFilename: 'document.pdf',
        filePath: '/uploads/suppliers/uuid-file.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      }
      const created = await repository.create(input)

      // Act
      const found = await repository.findById(created.id)

      // Assert
      expect(found).not.toBeNull()
      expect(found!.id).toBe(created.id)
      expect(found!.supplierId).toBe(testSupplierId)
      expect(found!.filename).toBe('uuid-file.pdf')
      expect(found!.originalFilename).toBe('document.pdf')
    })

    it('should return null for non-existent ID', async () => {
      // Act
      const found = await repository.findById(999999)

      // Assert
      expect(found).toBeNull()
    })
  })

  // ==========================================================================
  // findByOwner
  // ==========================================================================
  describe('findByOwner', () => {
    it('should return attachments for a supplier with pagination', async () => {
      // Arrange
      await repository.create({
        supplierId: testSupplierId,
        filename: 'file1.pdf',
        originalFilename: 'doc1.pdf',
        filePath: '/uploads/suppliers/file1.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      })
      await repository.create({
        supplierId: testSupplierId,
        filename: 'file2.pdf',
        originalFilename: 'doc2.pdf',
        filePath: '/uploads/suppliers/file2.pdf',
        fileSize: 2048,
        contentType: 'application/pdf',
      })

      // Act
      const result = await repository.findByOwner({
        supplierId: testSupplierId,
        limit: 10,
        offset: 0,
      })

      // Assert
      expect(result.attachments).toHaveLength(2)
      expect(result.total).toBe(2)
    })

    it('should return empty result for supplier with no attachments', async () => {
      // Act
      const result = await repository.findByOwner({
        supplierId: testSupplierId,
        limit: 10,
        offset: 0,
      })

      // Assert
      expect(result.attachments).toHaveLength(0)
      expect(result.total).toBe(0)
    })

    it('should respect limit parameter', async () => {
      // Arrange
      for (let i = 0; i < 5; i++) {
        await repository.create({
          supplierId: testSupplierId,
          filename: `file${i}.pdf`,
          originalFilename: `doc${i}.pdf`,
          filePath: `/uploads/suppliers/file${i}.pdf`,
          fileSize: 1024,
          contentType: 'application/pdf',
        })
      }

      // Act
      const result = await repository.findByOwner({
        supplierId: testSupplierId,
        limit: 2,
        offset: 0,
      })

      // Assert
      expect(result.attachments).toHaveLength(2)
      expect(result.total).toBe(5)
    })

    it('should respect offset parameter', async () => {
      // Arrange
      for (let i = 0; i < 5; i++) {
        await repository.create({
          supplierId: testSupplierId,
          filename: `file${i}.pdf`,
          originalFilename: `doc${i}.pdf`,
          filePath: `/uploads/suppliers/file${i}.pdf`,
          fileSize: 1024,
          contentType: 'application/pdf',
        })
      }

      // Act
      const result = await repository.findByOwner({
        supplierId: testSupplierId,
        limit: 10,
        offset: 3,
      })

      // Assert
      expect(result.attachments).toHaveLength(2)
      expect(result.total).toBe(5)
    })

    it('should order by uploadedAt descending (newest first)', async () => {
      // Arrange - Create with small delays to ensure different timestamps
      await repository.create({
        supplierId: testSupplierId,
        filename: 'old.pdf',
        originalFilename: 'old.pdf',
        filePath: '/uploads/suppliers/old.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      })
      await new Promise((resolve) => setTimeout(resolve, 10))
      await repository.create({
        supplierId: testSupplierId,
        filename: 'new.pdf',
        originalFilename: 'new.pdf',
        filePath: '/uploads/suppliers/new.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      })

      // Act
      const result = await repository.findByOwner({
        supplierId: testSupplierId,
        limit: 10,
        offset: 0,
      })

      // Assert
      expect(result.attachments[0].filename).toBe('new.pdf')
      expect(result.attachments[1].filename).toBe('old.pdf')
    })
  })

  // ==========================================================================
  // countByOwner
  // ==========================================================================
  describe('countByOwner', () => {
    it('should return correct count', async () => {
      // Arrange
      for (let i = 0; i < 3; i++) {
        await repository.create({
          supplierId: testSupplierId,
          filename: `file${i}.pdf`,
          originalFilename: `doc${i}.pdf`,
          filePath: `/uploads/suppliers/file${i}.pdf`,
          fileSize: 1024,
          contentType: 'application/pdf',
        })
      }

      // Act
      const count = await repository.countByOwner(testSupplierId)

      // Assert
      expect(count).toBe(3)
    })

    it('should return 0 for supplier with no attachments', async () => {
      // Act
      const count = await repository.countByOwner(testSupplierId)

      // Assert
      expect(count).toBe(0)
    })
  })

  // ==========================================================================
  // create
  // ==========================================================================
  describe('create', () => {
    it('should create attachment with all fields', async () => {
      // Arrange
      const input: CreateSupplierAttachmentInput = {
        supplierId: testSupplierId,
        filename: 'created-file.pdf',
        originalFilename: 'my-document.pdf',
        filePath: '/uploads/suppliers/created-file.pdf',
        fileSize: 2048,
        contentType: 'application/pdf',
      }

      // Act
      const attachment = await repository.create(input)

      // Assert
      expect(attachment.id).toBeDefined()
      expect(attachment.supplierId).toBe(testSupplierId)
      expect(attachment.filename).toBe('created-file.pdf')
      expect(attachment.originalFilename).toBe('my-document.pdf')
      expect(attachment.filePath).toBe('/uploads/suppliers/created-file.pdf')
      expect(attachment.fileSize).toBe(2048)
      expect(attachment.contentType).toBe('application/pdf')
      expect(attachment.uploadedAt).toBeInstanceOf(Date)
    })

    it('should create attachment with null optional fields', async () => {
      // Arrange
      const input: CreateSupplierAttachmentInput = {
        supplierId: testSupplierId,
        filename: 'minimal.bin',
        originalFilename: 'minimal.bin',
        filePath: '/uploads/suppliers/minimal.bin',
        fileSize: null,
        contentType: null,
      }

      // Act
      const attachment = await repository.create(input)

      // Assert
      expect(attachment.filePath).toBe('/uploads/suppliers/minimal.bin')
      expect(attachment.fileSize).toBeNull()
      expect(attachment.contentType).toBeNull()
    })

    it('should throw error for non-existent supplier (FK constraint)', async () => {
      // Arrange
      const input: CreateSupplierAttachmentInput = {
        supplierId: 999999,
        filename: 'file.pdf',
        originalFilename: 'file.pdf',
        filePath: '/uploads/suppliers/file.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      }

      // Act & Assert
      await expect(repository.create(input)).rejects.toThrow()
    })
  })

  // ==========================================================================
  // delete
  // ==========================================================================
  describe('delete', () => {
    it('should delete attachment successfully', async () => {
      // Arrange
      const attachment = await repository.create({
        supplierId: testSupplierId,
        filename: 'to-delete.pdf',
        originalFilename: 'to-delete.pdf',
        filePath: '/uploads/suppliers/to-delete.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      })

      // Act
      const result = await repository.delete(attachment.id)

      // Assert
      expect(result).toBe(true)

      // Verify deletion
      const deleted = await repository.findById(attachment.id)
      expect(deleted).toBeNull()
    })

    it('should return false for non-existent ID', async () => {
      // Act
      const result = await repository.delete(999999)

      // Assert
      expect(result).toBe(false)
    })
  })

  // ==========================================================================
  // Transactional Methods (tx*)
  // ==========================================================================
  describe('txFindById', () => {
    it('should work within a transaction', async () => {
      // Arrange
      const attachment = await repository.create({
        supplierId: testSupplierId,
        filename: 'tx-test.pdf',
        originalFilename: 'tx-test.pdf',
        filePath: '/uploads/suppliers/tx-test.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      })

      // Act
      const result = await db.transaction(async (tx) => {
        return repository.txFindById(tx, attachment.id)
      })

      // Assert
      expect(result).not.toBeNull()
      expect(result!.id).toBe(attachment.id)
    })
  })

  describe('txCreate', () => {
    it('should create within a transaction', async () => {
      // Act
      const result = await db.transaction(async (tx) => {
        return repository.txCreate(tx, {
          supplierId: testSupplierId,
          filename: 'tx-created.pdf',
          originalFilename: 'tx-created.pdf',
          filePath: '/uploads/suppliers/tx-created.pdf',
          fileSize: 1024,
          contentType: 'application/pdf',
        })
      })

      // Assert
      expect(result.id).toBeDefined()

      // Verify it persisted
      const found = await repository.findById(result.id)
      expect(found).not.toBeNull()
    })

    it('should rollback on transaction failure', async () => {
      // Arrange - Keep track of any created ID
      let createdId: number | null = null

      // Act
      try {
        await db.transaction(async (tx) => {
          const created = await repository.txCreate(tx, {
            supplierId: testSupplierId,
            filename: 'should-rollback.pdf',
            originalFilename: 'should-rollback.pdf',
            filePath: '/uploads/suppliers/should-rollback.pdf',
            fileSize: 1024,
            contentType: 'application/pdf',
          })
          createdId = created.id
          throw new Error('Simulated failure')
        })
      } catch {
        // Expected
      }

      // Assert - Should not exist due to rollback
      if (createdId) {
        const found = await repository.findById(createdId)
        expect(found).toBeNull()
      }
    })
  })

  describe('txDelete', () => {
    it('should delete within a transaction', async () => {
      // Arrange
      const attachment = await repository.create({
        supplierId: testSupplierId,
        filename: 'tx-delete.pdf',
        originalFilename: 'tx-delete.pdf',
        filePath: '/uploads/suppliers/tx-delete.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      })

      // Act
      const result = await db.transaction(async (tx) => {
        return repository.txDelete(tx, attachment.id)
      })

      // Assert
      expect(result).toBe(true)
      const found = await repository.findById(attachment.id)
      expect(found).toBeNull()
    })

    it('should rollback delete on transaction failure', async () => {
      // Arrange
      const attachment = await repository.create({
        supplierId: testSupplierId,
        filename: 'should-not-delete.pdf',
        originalFilename: 'should-not-delete.pdf',
        filePath: '/uploads/suppliers/should-not-delete.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      })

      // Act
      try {
        await db.transaction(async (tx) => {
          await repository.txDelete(tx, attachment.id)
          throw new Error('Force rollback')
        })
      } catch {
        // Expected
      }

      // Assert - Should still exist due to rollback
      const found = await repository.findById(attachment.id)
      expect(found).not.toBeNull()
    })
  })
})
