import { beforeEach, describe, expect, it } from 'bun:test'
import { DeleteAttachmentUseCase } from '@/shared/application/use-cases/delete-attachment.use-case'
import type { AttachmentConfig } from '@/shared/domain/attachments'
import { AttachmentNotFoundError, AttachmentOwnerMismatchError } from '@/shared/domain/attachments'
import {
  createTestAttachment,
  resetAttachmentFactory,
  type TestAttachment,
  type TestCreateAttachmentInput,
  type TestListAttachmentsOptions,
} from '../../../factories/attachment.factory'
import { createMockAttachmentRepository } from '../../../mocks/attachment.repository.mock'
import { createMockEventBus } from '../../../mocks/event-bus.mock'
import { createMockFileStorage } from '../../../mocks/file-storage.mock'
import { createMockUnitOfWork } from '../../../mocks/unit-of-work.mock'

describe('DeleteAttachmentUseCase', () => {
  let useCase: DeleteAttachmentUseCase<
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

  const CONFIG: AttachmentConfig = {
    ownerIdField: 'ownerId',
    storageSubdirectory: 'test',
    entityName: 'TestEntity',
  }

  const getOwnerIdFn = (attachment: TestAttachment): number => attachment.ownerId

  beforeEach(() => {
    resetAttachmentFactory()
    mockRepo = createMockAttachmentRepository()
    mockFileStorage = createMockFileStorage()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()

    useCase = new DeleteAttachmentUseCase(
      mockRepo,
      mockFileStorage,
      mockUow,
      mockEventBus,
      CONFIG,
      getOwnerIdFn
    )
  })

  describe('execute', () => {
    it('should delete attachment when it exists and belongs to owner', async () => {
      // Arrange
      const attachment = createTestAttachment({
        id: 1,
        ownerId: 123,
        filePath: '/uploads/test/file.pdf',
      })
      mockRepo._setFindByIdResult(attachment)
      mockRepo._setTxDeleteResult(true)

      // Act
      const result = await useCase.execute({
        ownerId: 123,
        attachmentId: 1,
      })

      // Assert
      expect(result.deleted).toBe(true)
      expect(mockRepo.findById).toHaveBeenCalledWith(1)
      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockFileStorage._getDeletedPaths()).toContain('/uploads/test/file.pdf')
      expect(mockEventBus._getPublishedEvents()).toHaveLength(1)
    })

    it('should throw AttachmentNotFoundError when attachment does not exist', async () => {
      // Arrange
      mockRepo._setFindByIdResult(null)

      // Act & Assert
      await expect(
        useCase.execute({
          ownerId: 123,
          attachmentId: 999,
        })
      ).rejects.toThrow(AttachmentNotFoundError)

      expect(mockRepo.findById).toHaveBeenCalledWith(999)
      expect(mockFileStorage.delete).not.toHaveBeenCalled()
      expect(mockRepo.txDelete).not.toHaveBeenCalled()
    })

    it('should throw AttachmentOwnerMismatchError when attachment belongs to different owner', async () => {
      // Arrange
      const attachment = createTestAttachment({ id: 1, ownerId: 456 }) // Different owner
      mockRepo._setFindByIdResult(attachment)

      // Act & Assert
      await expect(
        useCase.execute({
          ownerId: 123, // Requesting owner
          attachmentId: 1,
        })
      ).rejects.toThrow(AttachmentOwnerMismatchError)

      expect(mockRepo.findById).toHaveBeenCalledWith(1)
      expect(mockFileStorage.delete).not.toHaveBeenCalled()
      expect(mockRepo.txDelete).not.toHaveBeenCalled()
    })

    it('should not throw when file deletion fails (best effort)', async () => {
      // Arrange
      const attachment = createTestAttachment({
        id: 1,
        ownerId: 123,
        filePath: '/uploads/test/file.pdf',
      })
      mockRepo._setFindByIdResult(attachment)
      mockRepo._setTxDeleteResult(true)
      mockFileStorage._setDeleteShouldThrow(true, new Error('File not found'))

      // Act - should not throw
      const result = await useCase.execute({
        ownerId: 123,
        attachmentId: 1,
      })

      // Assert
      expect(result.deleted).toBe(true)
      expect(mockFileStorage.delete).toHaveBeenCalledTimes(1)
    })

    it('should publish attachment.deleted event with correct payload', async () => {
      // Arrange
      const attachment = createTestAttachment({
        id: 42,
        ownerId: 123,
        originalFilename: 'my-document.pdf',
      })
      mockRepo._setFindByIdResult(attachment)
      mockRepo._setTxDeleteResult(true)

      // Act
      await useCase.execute({
        ownerId: 123,
        attachmentId: 42,
      })

      // Assert
      const events = mockEventBus._getPublishedEvents()
      expect(events).toHaveLength(1)
      expect(events[0].eventName).toBe('testentity.attachment_deleted')
      expect(events[0].payload).toMatchObject({
        attachmentId: 42,
        ownerId: 123,
        ownerType: 'testentity',
        filename: 'my-document.pdf',
      })
    })

    it('should throw AttachmentNotFoundError when txDelete returns false', async () => {
      // Arrange
      const attachment = createTestAttachment({ id: 1, ownerId: 123 })
      mockRepo._setFindByIdResult(attachment)
      mockRepo._setTxDeleteResult(false) // Simulate concurrent deletion

      // Act & Assert
      await expect(
        useCase.execute({
          ownerId: 123,
          attachmentId: 1,
        })
      ).rejects.toThrow(AttachmentNotFoundError)
    })
  })
})
