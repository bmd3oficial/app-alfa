import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type {
  ContractAttachment,
  CreateContractAttachmentInput,
  ListContractAttachmentsOptions,
} from '@/enterprise/contracts/domain/contract-attachment.entity'
import { DrizzleAttachmentRepository } from '@/shared/infra/database/drizzle-attachment.repository'
import { users } from '@/shared/infra/database/schema/auth'
import { clients } from '@/shared/infra/database/schema/clients'
import { contractAttachments, contracts } from '@/shared/infra/database/schema/contracts'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../../../helpers/test-db'

describe('DrizzleContractAttachmentRepository (Integration)', () => {
  let repository: DrizzleAttachmentRepository<
    ContractAttachment,
    CreateContractAttachmentInput,
    ListContractAttachmentsOptions
  >
  let testContractId: number
  let testUserId: string

  beforeAll(async () => {
    await setupTestDb()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    // Clean contract-related tables only. Don't TRUNCATE users because
    // TRUNCATE CASCADE on users locks dozens of FK-dependent tables, causing timeouts.
    // Instead, create a fresh unique user each test (unique ID/email).
    await cleanSpecificTables(['contract_attachments', 'contracts', 'clients'])

    const db = getTestDb()
    repository = new DrizzleAttachmentRepository<
      ContractAttachment,
      CreateContractAttachmentInput,
      ListContractAttachmentsOptions
    >(db, {
      table: contractAttachments,
      idColumn: contractAttachments.id,
      ownerIdColumn: contractAttachments.contractId,
      uploadedAtColumn: contractAttachments.uploadedAt,
      getOwnerId: (options) => options.contractId,
      toInsertValues: (input) => ({
        contractId: input.contractId,
        filename: input.filename,
        originalFilename: input.originalFilename,
        filePath: input.filePath,
        fileSize: input.fileSize,
        contentType: input.contentType,
      }),
    })

    // Create test user fresh each test (survives cross-file TRUNCATE CASCADE)
    testUserId = `contract-attach-user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    await db.insert(users).values({
      id: testUserId,
      name: 'Contract Attachment Test User',
      email: `contract-attach-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@test.com`,
      emailVerified: true,
    })

    // Create test client
    const clientResult = await db
      .insert(clients)
      .values({
        razaoSocial: 'Test Client LTDA',
        cnpj: `12.345.678/0001-${String(Date.now()).slice(-2)}`,
        status: 'Ativo',
      })
      .returning()

    // Create test contract
    const contractResult = await db
      .insert(contracts)
      .values({
        title: 'Test Contract',
        clientId: clientResult[0].id,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        userId: testUserId,
        status: 'Ativo',
      })
      .returning()
    testContractId = contractResult[0].id
  })

  function createValidAttachmentInput(
    overrides: Partial<CreateContractAttachmentInput> = {}
  ): CreateContractAttachmentInput {
    return {
      contractId: testContractId,
      filename: `file-${Date.now()}.pdf`,
      originalFilename: 'document.pdf',
      filePath: '/uploads/contracts/file.pdf',
      fileSize: 1024,
      contentType: 'application/pdf',
      ...overrides,
    }
  }

  describe('create', () => {
    it('should create an attachment successfully', async () => {
      const input = createValidAttachmentInput({ originalFilename: 'test-file.pdf' })

      const result = await repository.create(input)

      expect(result).toBeDefined()
      expect(result.id).toBeGreaterThan(0)
      expect(result.contractId).toBe(testContractId)
      expect(result.originalFilename).toBe('test-file.pdf')
      expect(result.fileSize).toBe(1024)
      expect(result.contentType).toBe('application/pdf')
      expect(result.uploadedAt).toBeInstanceOf(Date)
    })

    it('should create attachment with all fields', async () => {
      const input = createValidAttachmentInput({
        filename: 'unique-file-name.pdf',
        originalFilename: 'My Document.pdf',
        filePath: '/uploads/contracts/2024/unique-file-name.pdf',
        fileSize: 2048,
        contentType: 'application/pdf',
      })

      const result = await repository.create(input)

      expect(result.filename).toBe('unique-file-name.pdf')
      expect(result.originalFilename).toBe('My Document.pdf')
      expect(result.filePath).toBe('/uploads/contracts/2024/unique-file-name.pdf')
      expect(result.fileSize).toBe(2048)
    })
  })

  describe('findById', () => {
    it('should find attachment by id', async () => {
      const created = await repository.create(
        createValidAttachmentInput({ originalFilename: 'findme.pdf' })
      )

      const result = await repository.findById(created.id)

      expect(result).not.toBeNull()
      expect(result!.id).toBe(created.id)
      expect(result!.originalFilename).toBe('findme.pdf')
    })

    it('should return null when attachment not found', async () => {
      const result = await repository.findById(999999)

      expect(result).toBeNull()
    })
  })

  describe('findByOwner', () => {
    it('should return attachments for a contract', async () => {
      await repository.create(createValidAttachmentInput({ originalFilename: 'file1.pdf' }))
      await repository.create(createValidAttachmentInput({ originalFilename: 'file2.pdf' }))
      await repository.create(createValidAttachmentInput({ originalFilename: 'file3.pdf' }))

      const result = await repository.findByOwner({ contractId: testContractId })

      expect(result.attachments).toHaveLength(3)
      expect(result.total).toBe(3)
    })

    it('should return empty array when no attachments exist', async () => {
      const result = await repository.findByOwner({ contractId: testContractId })

      expect(result.attachments).toHaveLength(0)
      expect(result.total).toBe(0)
    })

    it('should apply pagination with limit', async () => {
      await repository.create(createValidAttachmentInput({ originalFilename: 'file1.pdf' }))
      await repository.create(createValidAttachmentInput({ originalFilename: 'file2.pdf' }))
      await repository.create(createValidAttachmentInput({ originalFilename: 'file3.pdf' }))

      const result = await repository.findByOwner({ contractId: testContractId, limit: 2 })

      expect(result.attachments).toHaveLength(2)
      expect(result.total).toBe(3) // Total is still 3
    })

    it('should apply pagination with offset', async () => {
      await repository.create(createValidAttachmentInput({ originalFilename: 'file1.pdf' }))
      await repository.create(createValidAttachmentInput({ originalFilename: 'file2.pdf' }))
      await repository.create(createValidAttachmentInput({ originalFilename: 'file3.pdf' }))

      const result = await repository.findByOwner({
        contractId: testContractId,
        limit: 2,
        offset: 2,
      })

      expect(result.attachments).toHaveLength(1)
      expect(result.total).toBe(3)
    })

    it('should only return attachments for specified contract', async () => {
      // Create another contract
      const db = getTestDb()
      const anotherUser = `test-user-other-${Date.now()}`
      await db.insert(users).values({
        id: anotherUser,
        name: 'Another User',
        email: `another-${Date.now()}@example.com`,
        emailVerified: true,
      })

      const anotherClient = await db
        .insert(clients)
        .values({
          razaoSocial: 'Another Client',
          cnpj: `99.888.777/0001-${String(Date.now()).slice(-2)}`,
          status: 'Ativo',
        })
        .returning()

      const anotherContract = await db
        .insert(contracts)
        .values({
          title: 'Another Contract',
          clientId: anotherClient[0].id,
          startDate: new Date('2024-01-01'),
          endDate: new Date('2024-12-31'),
          userId: anotherUser,
          status: 'Ativo',
        })
        .returning()

      // Create attachments for both contracts
      await repository.create(createValidAttachmentInput({ originalFilename: 'mine.pdf' }))
      await repository.create(
        createValidAttachmentInput({
          contractId: anotherContract[0].id,
          originalFilename: 'theirs.pdf',
        })
      )

      const result = await repository.findByOwner({ contractId: testContractId })

      expect(result.attachments).toHaveLength(1)
      expect(result.attachments[0].originalFilename).toBe('mine.pdf')
    })

    it('should order attachments by uploadedAt descending', async () => {
      // Create attachments with slight delay to ensure different timestamps
      const first = await repository.create(
        createValidAttachmentInput({ originalFilename: 'first.pdf' })
      )
      const second = await repository.create(
        createValidAttachmentInput({ originalFilename: 'second.pdf' })
      )
      const third = await repository.create(
        createValidAttachmentInput({ originalFilename: 'third.pdf' })
      )

      const result = await repository.findByOwner({ contractId: testContractId })

      // Most recent first
      expect(result.attachments[0].id).toBe(third.id)
      expect(result.attachments[1].id).toBe(second.id)
      expect(result.attachments[2].id).toBe(first.id)
    })
  })

  describe('countByOwner', () => {
    it('should count attachments for a contract', async () => {
      await repository.create(createValidAttachmentInput())
      await repository.create(createValidAttachmentInput())
      await repository.create(createValidAttachmentInput())

      const result = await repository.countByOwner(testContractId)

      expect(result).toBe(3)
    })

    it('should return 0 when no attachments exist', async () => {
      const result = await repository.countByOwner(testContractId)

      expect(result).toBe(0)
    })
  })

  describe('delete', () => {
    it('should delete attachment successfully', async () => {
      const created = await repository.create(createValidAttachmentInput())

      const result = await repository.delete(created.id)

      expect(result).toBe(true)

      // Verify it's deleted
      const found = await repository.findById(created.id)
      expect(found).toBeNull()
    })

    it('should return false when attachment not found', async () => {
      const result = await repository.delete(999999)

      expect(result).toBe(false)
    })

    it('should only delete the specified attachment', async () => {
      const attachment1 = await repository.create(
        createValidAttachmentInput({ originalFilename: 'keep.pdf' })
      )
      const attachment2 = await repository.create(
        createValidAttachmentInput({ originalFilename: 'delete.pdf' })
      )

      await repository.delete(attachment2.id)

      // First attachment should still exist
      const remaining = await repository.findById(attachment1.id)
      expect(remaining).not.toBeNull()
      expect(remaining!.originalFilename).toBe('keep.pdf')

      // Second attachment should be gone
      const deleted = await repository.findById(attachment2.id)
      expect(deleted).toBeNull()
    })
  })
})
