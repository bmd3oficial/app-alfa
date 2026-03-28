import { beforeEach, describe, expect, it } from 'bun:test'
import { DownloadAttachmentUseCase } from '@/shared/application/use-cases/download-attachment.use-case'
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
import { createMockFileStorage } from '../../../mocks/file-storage.mock'

describe('DownloadAttachmentUseCase', () => {
  let useCase: DownloadAttachmentUseCase<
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

    useCase = new DownloadAttachmentUseCase(mockRepo, mockFileStorage, CONFIG, getOwnerIdFn)
  })

  describe('execute', () => {
    it('should return file data when attachment exists and belongs to owner', async () => {
      // Arrange
      const attachment = createTestAttachment({
        id: 1,
        ownerId: 123,
        filePath: '/uploads/test/file.pdf',
        originalFilename: 'document.pdf',
        contentType: 'application/pdf',
      })
      mockRepo._setFindByIdResult(attachment)
      const fileContent = Buffer.from('PDF content here')
      mockFileStorage._setReadFileResult(fileContent)

      // Act
      const result = await useCase.execute({
        ownerId: 123,
        attachmentId: 1,
      })

      // Assert
      expect(result.data).toEqual(fileContent)
      expect(result.filename).toBe('document.pdf')
      expect(result.mimeType).toBe('application/pdf')
      expect(mockRepo.findById).toHaveBeenCalledWith(1)
      expect(mockFileStorage.readFile).toHaveBeenCalledWith('/uploads/test/file.pdf')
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
      expect(mockFileStorage.readFile).not.toHaveBeenCalled()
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
      expect(mockFileStorage.readFile).not.toHaveBeenCalled()
    })

    it('should use default mime type when contentType is null', async () => {
      // Arrange
      const attachment = createTestAttachment({
        id: 1,
        ownerId: 123,
        filePath: '/uploads/test/file.bin',
        contentType: null,
      })
      mockRepo._setFindByIdResult(attachment)

      // Act
      const result = await useCase.execute({
        ownerId: 123,
        attachmentId: 1,
      })

      // Assert
      expect(result.mimeType).toBe('application/octet-stream')
    })

    it('should return correct filename from originalFilename', async () => {
      // Arrange
      const attachment = createTestAttachment({
        id: 1,
        ownerId: 123,
        filename: 'uuid-hash-file.pdf', // Internal filename
        originalFilename: 'My Important Document.pdf', // User's original filename
      })
      mockRepo._setFindByIdResult(attachment)

      // Act
      const result = await useCase.execute({
        ownerId: 123,
        attachmentId: 1,
      })

      // Assert
      expect(result.filename).toBe('My Important Document.pdf')
    })
  })
})
