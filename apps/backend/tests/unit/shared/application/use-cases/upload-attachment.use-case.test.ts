import { beforeEach, describe, expect, it, mock } from 'bun:test'
import {
  type OwnerExistsChecker,
  UploadAttachmentUseCase,
} from '@/shared/application/use-cases/upload-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import { NotFoundError } from '@/shared/errors/domain-error'
import {
  createTestAttachment,
  resetAttachmentFactory,
  type TestAttachment,
  type TestCreateAttachmentInput,
  type TestListAttachmentsOptions,
} from '../../../factories/attachment.factory'
import { createMockAttachmentRepository } from '../../../mocks/attachment.repository.mock'
import { createMockEventBus } from '../../../mocks/event-bus.mock'
import { createMockFileStorage, type DEFAULT_UPLOAD_RESULT } from '../../../mocks/file-storage.mock'
import { createMockUnitOfWork } from '../../../mocks/unit-of-work.mock'

describe('UploadAttachmentUseCase', () => {
  let useCase: UploadAttachmentUseCase<
    TestAttachment,
    TestCreateAttachmentInput,
    TestListAttachmentsOptions
  >
  let mockRepo: ReturnType<
    typeof createMockAttachmentRepository<
      TestAttachment,
      TestCreateAttachmentInput,
      TestListAttachmentsOptions
    >
  >
  let mockFileStorage: ReturnType<typeof createMockFileStorage>
  let mockEventBus: ReturnType<typeof createMockEventBus>
  let mockUow: ReturnType<typeof createMockUnitOfWork>
  let mockOwnerChecker: OwnerExistsChecker & {
    exists: ReturnType<typeof mock>
    txExists: ReturnType<typeof mock>
  }

  const CONFIG: AttachmentConfig = {
    ownerIdField: 'ownerId',
    storageSubdirectory: 'test',
    entityName: 'TestEntity',
  }

  beforeEach(() => {
    resetAttachmentFactory()
    mockRepo = createMockAttachmentRepository()
    mockFileStorage = createMockFileStorage()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()
    mockOwnerChecker = {
      exists: mock(async (_id: number) => true),
      txExists: mock(async (_ctx: unknown, _id: number) => true),
    }

    const createInputFn = (
      ownerId: number,
      uploadResult: typeof DEFAULT_UPLOAD_RESULT
    ): TestCreateAttachmentInput => ({
      ownerId,
      filename: uploadResult.filename,
      originalFilename: uploadResult.originalFilename,
      filePath: uploadResult.filePath,
      fileSize: uploadResult.fileSize,
      contentType: uploadResult.contentType,
    })

    useCase = new UploadAttachmentUseCase(
      mockOwnerChecker,
      mockRepo,
      mockFileStorage,
      mockUow,
      mockEventBus,
      CONFIG,
      createInputFn
    )
  })

  describe('execute', () => {
    it('should upload file and create attachment when owner exists', async () => {
      // Arrange
      const expectedAttachment = createTestAttachment({ id: 1, ownerId: 123 })
      mockOwnerChecker.exists = mock(async () => true)
      mockOwnerChecker.txExists = mock(async () => true)
      mockRepo._setTxCreateResult(expectedAttachment)
      const file = new Blob(['test content'], { type: 'application/pdf' })

      // Act
      const result = await useCase.execute({
        ownerId: 123,
        file,
        description: 'Test file',
      })

      // Assert
      expect(result).toEqual(expectedAttachment)
      expect(mockOwnerChecker.exists).toHaveBeenCalledWith(123)
      expect(mockFileStorage.upload).toHaveBeenCalledTimes(1)
      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockEventBus._getPublishedEvents()).toHaveLength(1)
      expect(mockEventBus._getPublishedEvents()[0].eventName).toBe('testentity.attachment_uploaded')
    })

    it('should throw NotFoundError when owner does not exist', async () => {
      // Arrange
      mockOwnerChecker.exists = mock(async () => false)
      const file = new Blob(['test content'], { type: 'application/pdf' })

      // Act & Assert
      await expect(
        useCase.execute({
          ownerId: 999,
          file,
        })
      ).rejects.toThrow(NotFoundError)

      expect(mockOwnerChecker.exists).toHaveBeenCalledWith(999)
      expect(mockFileStorage.upload).not.toHaveBeenCalled()
      expect(mockRepo.txCreate).not.toHaveBeenCalled()
    })

    it('should delete uploaded file when database operation fails (compensating transaction)', async () => {
      // Arrange
      mockOwnerChecker.exists = mock(async () => true)
      mockOwnerChecker.txExists = mock(async () => true)
      // Simulate DB failure by not setting txCreateResult
      const file = new Blob(['test content'], { type: 'application/pdf' })

      // Act & Assert
      await expect(
        useCase.execute({
          ownerId: 123,
          file,
        })
      ).rejects.toThrow()

      // Verify compensating action - file should be deleted
      expect(mockFileStorage.upload).toHaveBeenCalledTimes(1)
      expect(mockFileStorage.delete).toHaveBeenCalledTimes(1)
      const deletedPaths = mockFileStorage._getDeletedPaths()
      expect(deletedPaths).toHaveLength(1)
      expect(deletedPaths[0]).toContain('/uploads/test/')
    })

    it('should publish attachment.uploaded event with correct payload', async () => {
      // Arrange
      const expectedAttachment = createTestAttachment({ id: 42, ownerId: 123 })
      mockOwnerChecker.exists = mock(async () => true)
      mockOwnerChecker.txExists = mock(async () => true)
      mockRepo._setTxCreateResult(expectedAttachment)
      const file = new Blob(['test content'], { type: 'application/pdf' })

      // Act
      await useCase.execute({
        ownerId: 123,
        file,
      })

      // Assert
      const events = mockEventBus._getPublishedEvents()
      expect(events).toHaveLength(1)
      expect(events[0].eventName).toBe('testentity.attachment_uploaded')
      expect(events[0].payload).toMatchObject({
        attachmentId: 42,
        ownerId: 123,
        ownerType: 'testentity',
      })
    })

    it('should use correct storage subdirectory from config', async () => {
      // Arrange
      const expectedAttachment = createTestAttachment()
      mockOwnerChecker.exists = mock(async () => true)
      mockOwnerChecker.txExists = mock(async () => true)
      mockRepo._setTxCreateResult(expectedAttachment)
      const file = new Blob(['test content'], { type: 'application/pdf' })

      // Act
      await useCase.execute({
        ownerId: 1,
        file,
      })

      // Assert
      expect(mockFileStorage.upload).toHaveBeenCalledWith(file, 'test')
    })
  })
})
