/**
 * Integration Tests: DrizzleClientAttachmentRepository
 *
 * Tests the DrizzleClientAttachmentRepository against a real PostgreSQL database.
 * Covers all CRUD operations and transactional methods.
 *
 * These tests require a running PostgreSQL database.
 * Set TEST_DATABASE_URL or DATABASE_URL environment variable.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type {
  ClientAttachment,
  CreateClientAttachmentInput,
  ListClientAttachmentsOptions,
} from '@/enterprise/clients/domain/client-attachment.entity'
import { DrizzleAttachmentRepository } from '@/shared/infra/database/drizzle-attachment.repository'
import { clientAttachments, clients } from '@/shared/infra/database/schema/clients'
import {
  cleanSpecificTables,
  setupTestDb,
  type TestDatabase,
  teardownTestDb,
} from '../../helpers/test-db'

describe('DrizzleClientAttachmentRepository (Integration)', () => {
  let db: TestDatabase
  let repository: DrizzleAttachmentRepository<
    ClientAttachment,
    CreateClientAttachmentInput,
    ListClientAttachmentsOptions
  >
  let testClientId: number

  beforeAll(async () => {
    db = await setupTestDb()
    repository = new DrizzleAttachmentRepository<
      ClientAttachment,
      CreateClientAttachmentInput,
      ListClientAttachmentsOptions
    >(db, {
      table: clientAttachments,
      idColumn: clientAttachments.id,
      ownerIdColumn: clientAttachments.clientId,
      uploadedAtColumn: clientAttachments.uploadedAt,
      getOwnerId: (options) => options.clientId,
      toInsertValues: (input) => ({
        clientId: input.clientId,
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
    await cleanSpecificTables(['client_attachments', 'clients'])

    // Create a test client for FK constraint
    const [client] = await db
      .insert(clients)
      .values({
        razaoSocial: 'Test Client',
        cnpj: `${Date.now()}`, // Unique CNPJ
        status: 'Ativo',
      })
      .returning()
    testClientId = client.id
  })

  // ==========================================================================
  // findById
  // ==========================================================================
  describe('findById', () => {
    it('should return attachment when it exists', async () => {
      // Arrange
      const input: CreateClientAttachmentInput = {
        clientId: testClientId,
        filename: 'uuid-file.pdf',
        originalFilename: 'document.pdf',
        filePath: '/uploads/clients/uuid-file.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      }
      const created = await repository.create(input)

      // Act
      const found = await repository.findById(created.id)

      // Assert
      expect(found).not.toBeNull()
      expect(found!.id).toBe(created.id)
      expect(found!.clientId).toBe(testClientId)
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
    it('should return attachments for a client with pagination', async () => {
      // Arrange
      await repository.create({
        clientId: testClientId,
        filename: 'file1.pdf',
        originalFilename: 'doc1.pdf',
        filePath: '/uploads/clients/file1.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      })
      await repository.create({
        clientId: testClientId,
        filename: 'file2.pdf',
        originalFilename: 'doc2.pdf',
        filePath: '/uploads/clients/file2.pdf',
        fileSize: 2048,
        contentType: 'application/pdf',
      })

      // Act
      const result = await repository.findByOwner({
        clientId: testClientId,
        limit: 10,
        offset: 0,
      })

      // Assert
      expect(result.attachments).toHaveLength(2)
      expect(result.total).toBe(2)
    })

    it('should return empty result for client with no attachments', async () => {
      // Act
      const result = await repository.findByOwner({
        clientId: testClientId,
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
          clientId: testClientId,
          filename: `file${i}.pdf`,
          originalFilename: `doc${i}.pdf`,
          filePath: `/uploads/clients/file${i}.pdf`,
          fileSize: 1024,
          contentType: 'application/pdf',
        })
      }

      // Act
      const result = await repository.findByOwner({
        clientId: testClientId,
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
          clientId: testClientId,
          filename: `file${i}.pdf`,
          originalFilename: `doc${i}.pdf`,
          filePath: `/uploads/clients/file${i}.pdf`,
          fileSize: 1024,
          contentType: 'application/pdf',
        })
      }

      // Act
      const result = await repository.findByOwner({
        clientId: testClientId,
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
        clientId: testClientId,
        filename: 'old.pdf',
        originalFilename: 'old.pdf',
        filePath: '/uploads/clients/old.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      })
      await new Promise((resolve) => setTimeout(resolve, 10))
      await repository.create({
        clientId: testClientId,
        filename: 'new.pdf',
        originalFilename: 'new.pdf',
        filePath: '/uploads/clients/new.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
      })

      // Act
      const result = await repository.findByOwner({
        clientId: testClientId,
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
          clientId: testClientId,
          filename: `file${i}.pdf`,
          originalFilename: `doc${i}.pdf`,
          filePath: `/uploads/clients/file${i}.pdf`,
          fileSize: 1024,
          contentType: 'application/pdf',
        })
      }

      // Act
      const count = await repository.countByOwner(testClientId)

      // Assert
      expect(count).toBe(3)
    })

    it('should return 0 for client with no attachments', async () => {
      // Act
      const count = await repository.countByOwner(testClientId)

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
      const input: CreateClientAttachmentInput = {
        clientId: testClientId,
        filename: 'created-file.pdf',
        originalFilename: 'my-document.pdf',
        filePath: '/uploads/clients/created-file.pdf',
        fileSize: 2048,
        contentType: 'application/pdf',
      }

      // Act
      const attachment = await repository.create(input)

      // Assert
      expect(attachment.id).toBeDefined()
      expect(attachment.clientId).toBe(testClientId)
      expect(attachment.filename).toBe('created-file.pdf')
      expect(attachment.originalFilename).toBe('my-document.pdf')
      expect(attachment.filePath).toBe('/uploads/clients/created-file.pdf')
      expect(attachment.fileSize).toBe(2048)
      expect(attachment.contentType).toBe('application/pdf')
      expect(attachment.uploadedAt).toBeInstanceOf(Date)
    })

    it('should create attachment with null optional fields', async () => {
      // Arrange
      const input: CreateClientAttachmentInput = {
        clientId: testClientId,
        filename: 'minimal.bin',
        originalFilename: 'minimal.bin',
        filePath: '/uploads/clients/minimal.bin', // filePath is NOT NULL in clients schema
        fileSize: null,
        contentType: null,
      }

      // Act
      const attachment = await repository.create(input)

      // Assert
      expect(attachment.fileSize).toBeNull()
      expect(attachment.contentType).toBeNull()
    })

    it('should throw error for non-existent client (FK constraint)', async () => {
      // Arrange
      const input: CreateClientAttachmentInput = {
        clientId: 999999,
        filename: 'file.pdf',
        originalFilename: 'file.pdf',
        filePath: '/uploads/clients/file.pdf',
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
        clientId: testClientId,
        filename: 'to-delete.pdf',
        originalFilename: 'to-delete.pdf',
        filePath: '/uploads/clients/to-delete.pdf',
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
        clientId: testClientId,
        filename: 'tx-test.pdf',
        originalFilename: 'tx-test.pdf',
        filePath: '/uploads/clients/tx-test.pdf',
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
          clientId: testClientId,
          filename: 'tx-created.pdf',
          originalFilename: 'tx-created.pdf',
          filePath: '/uploads/clients/tx-created.pdf',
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
            clientId: testClientId,
            filename: 'should-rollback.pdf',
            originalFilename: 'should-rollback.pdf',
            filePath: '/uploads/clients/should-rollback.pdf',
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
        clientId: testClientId,
        filename: 'tx-delete.pdf',
        originalFilename: 'tx-delete.pdf',
        filePath: '/uploads/clients/tx-delete.pdf',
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
        clientId: testClientId,
        filename: 'should-not-delete.pdf',
        originalFilename: 'should-not-delete.pdf',
        filePath: '/uploads/clients/should-not-delete.pdf',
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
