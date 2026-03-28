import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { UploadAttachmentUseCase } from '@/enterprise/measurements/application/use-cases/upload-attachment.use-case'
import { MeasurementNotFoundError } from '@/enterprise/measurements/domain/errors/measurement.errors'
import { ValidationError } from '@/shared/errors/domain-error'
import {
  createMeasurement,
  createMeasurementAttachment,
  resetMeasurementFactory,
} from '../../../../factories/measurement.factory'
import { createMockFileStorage, DEFAULT_UPLOAD_RESULT } from '../../../../mocks/file-storage.mock'
import { createMockMeasurementRepository } from '../../../../mocks/measurement.repository.mock'
import { createMockMeasurementAttachmentRepository } from '../../../../mocks/measurement-attachment.repository.mock'

describe('UploadAttachmentUseCase', () => {
  let useCase: UploadAttachmentUseCase
  let mockMeasurementRepo: ReturnType<typeof createMockMeasurementRepository>
  let mockAttachmentRepo: ReturnType<typeof createMockMeasurementAttachmentRepository>
  let mockFileStorage: ReturnType<typeof createMockFileStorage>

  // Helper to create mock file
  function createMockFile(
    overrides: Partial<{
      name: string
      type: string
      size: number
      content: ArrayBuffer
    }> = {}
  ) {
    const content = overrides.content ?? new ArrayBuffer(1024)
    return {
      name: overrides.name ?? 'test-file.pdf',
      type: overrides.type ?? 'application/pdf',
      size: overrides.size ?? content.byteLength,
      arrayBuffer: mock(async () => content),
    }
  }

  beforeEach(() => {
    resetMeasurementFactory()
    mockMeasurementRepo = createMockMeasurementRepository()
    mockAttachmentRepo = createMockMeasurementAttachmentRepository()
    mockFileStorage = createMockFileStorage()
    useCase = new UploadAttachmentUseCase(mockMeasurementRepo, mockAttachmentRepo, mockFileStorage)
  })

  describe('execute - success scenarios', () => {
    it('should upload attachment when measurement exists and file is valid', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const mockFile = createMockFile()
      const createdAttachment = createMeasurementAttachment(42, { id: 1 })

      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setCreateResult(createdAttachment)

      // Act
      const result = await useCase.execute({
        measurementId: 42,
        file: mockFile,
      })

      // Assert
      expect(result.attachment).toEqual(createdAttachment)
      expect(mockAttachmentRepo.create).toHaveBeenCalled()
      expect(mockFileStorage.upload).toHaveBeenCalled()
    })

    it('should accept PDF files', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const mockFile = createMockFile({ type: 'application/pdf' })
      const createdAttachment = createMeasurementAttachment(42, { id: 1 })

      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setCreateResult(createdAttachment)

      // Act
      const result = await useCase.execute({
        measurementId: 42,
        file: mockFile,
      })

      // Assert
      expect(result.attachment).toBeDefined()
    })

    it('should accept JPEG images', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const mockFile = createMockFile({ name: 'photo.jpg', type: 'image/jpeg' })
      const createdAttachment = createMeasurementAttachment(42, { id: 1 })

      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setCreateResult(createdAttachment)

      // Act
      const result = await useCase.execute({
        measurementId: 42,
        file: mockFile,
      })

      // Assert
      expect(result.attachment).toBeDefined()
    })

    it('should accept PNG images', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const mockFile = createMockFile({ name: 'image.png', type: 'image/png' })
      const createdAttachment = createMeasurementAttachment(42, { id: 1 })

      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setCreateResult(createdAttachment)

      // Act
      const result = await useCase.execute({
        measurementId: 42,
        file: mockFile,
      })

      // Assert
      expect(result.attachment).toBeDefined()
    })

    it('should accept Excel files', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const mockFile = createMockFile({
        name: 'spreadsheet.xlsx',
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      const createdAttachment = createMeasurementAttachment(42, { id: 1 })

      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setCreateResult(createdAttachment)

      // Act
      const result = await useCase.execute({
        measurementId: 42,
        file: mockFile,
      })

      // Assert
      expect(result.attachment).toBeDefined()
    })

    it('should accept Word documents', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const mockFile = createMockFile({
        name: 'document.docx',
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      })
      const createdAttachment = createMeasurementAttachment(42, { id: 1 })

      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setCreateResult(createdAttachment)

      // Act
      const result = await useCase.execute({
        measurementId: 42,
        file: mockFile,
      })

      // Assert
      expect(result.attachment).toBeDefined()
    })

    it('should pass subdirectory measurements/{id} to FileStoragePort', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const mockFile = createMockFile()
      const createdAttachment = createMeasurementAttachment(42, { id: 1 })

      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setCreateResult(createdAttachment)

      // Act
      await useCase.execute({
        measurementId: 42,
        file: mockFile,
      })

      // Assert
      const uploadCall = (mockFileStorage.upload as ReturnType<typeof mock>).mock.calls[0]
      expect(uploadCall[1]).toBe('measurements/42')
    })
  })

  describe('execute - error scenarios', () => {
    it('should throw MeasurementNotFoundError when measurement does not exist', async () => {
      // Arrange
      mockMeasurementRepo._setFindByIdResult(null)
      const mockFile = createMockFile()

      // Act & Assert
      await expect(useCase.execute({ measurementId: 999, file: mockFile })).rejects.toThrow(
        MeasurementNotFoundError
      )
    })

    it('should throw ValidationError for unsupported file type', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      mockMeasurementRepo._setFindByIdResult(measurement)

      const mockFile = createMockFile({
        name: 'malware.exe',
        type: 'application/x-executable',
      })

      // Act & Assert
      await expect(useCase.execute({ measurementId: 42, file: mockFile })).rejects.toThrow(
        ValidationError
      )
    })

    it('should throw ValidationError for file exceeding 10MB', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      mockMeasurementRepo._setFindByIdResult(measurement)

      const mockFile = createMockFile({
        size: 11 * 1024 * 1024, // 11MB
      })

      // Act & Assert
      await expect(useCase.execute({ measurementId: 42, file: mockFile })).rejects.toThrow(
        ValidationError
      )
    })

    it('should throw ValidationError for text/plain files', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      mockMeasurementRepo._setFindByIdResult(measurement)

      const mockFile = createMockFile({
        name: 'readme.txt',
        type: 'text/plain',
      })

      // Act & Assert
      await expect(useCase.execute({ measurementId: 42, file: mockFile })).rejects.toThrow(
        ValidationError
      )
    })

    it('should cleanup file via FileStoragePort on database error (compensating transaction)', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      mockMeasurementRepo._setFindByIdResult(measurement)

      const mockFile = createMockFile()
      const dbError = new Error('Database connection failed')

      // Make create throw an error
      mockAttachmentRepo.create = mock(async () => {
        throw dbError
      })

      // Act & Assert
      await expect(useCase.execute({ measurementId: 42, file: mockFile })).rejects.toThrow(
        'Database connection failed'
      )

      // Verify cleanup was attempted via FileStoragePort.delete
      expect(mockFileStorage.delete).toHaveBeenCalled()
      const deletedPaths = mockFileStorage._getDeletedPaths()
      expect(deletedPaths.length).toBe(1)
    })

    it('should not throw if file cleanup fails after DB error', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      mockMeasurementRepo._setFindByIdResult(measurement)

      const mockFile = createMockFile()
      const dbError = new Error('Database connection failed')

      // Make create throw an error
      mockAttachmentRepo.create = mock(async () => {
        throw dbError
      })

      // Make delete also fail
      mockFileStorage._setDeleteShouldThrow(true, new Error('Delete failed'))

      // Act & Assert - should still throw the original DB error, not the delete error
      await expect(useCase.execute({ measurementId: 42, file: mockFile })).rejects.toThrow(
        'Database connection failed'
      )
    })
  })

  describe('file extension handling', () => {
    it('should handle filenames without extension', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const mockFile = createMockFile({
        name: 'noextension',
        type: 'application/pdf',
      })
      const createdAttachment = createMeasurementAttachment(42, { id: 1 })

      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setCreateResult(createdAttachment)

      // Act
      const result = await useCase.execute({
        measurementId: 42,
        file: mockFile,
      })

      // Assert
      expect(result.attachment).toBeDefined()
    })

    it('should handle filenames with path components (security)', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      // Filename with path traversal attempt
      const mockFile = createMockFile({
        name: '../../../etc/passwd.pdf',
        type: 'application/pdf',
      })
      const createdAttachment = createMeasurementAttachment(42, { id: 1 })

      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setCreateResult(createdAttachment)

      // Act - should not throw, FileStoragePort handles filename generation
      const result = await useCase.execute({
        measurementId: 42,
        file: mockFile,
      })

      // Assert
      expect(result.attachment).toBeDefined()
    })
  })
})
