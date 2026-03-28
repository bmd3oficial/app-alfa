import { beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'
import { GetAttachmentUseCase } from '@/enterprise/measurements/application/use-cases/get-attachment.use-case'
import { MeasurementNotFoundError } from '@/enterprise/measurements/domain/errors/measurement.errors'
import { NotFoundError } from '@/shared/errors/domain-error'
import {
  createMeasurement,
  createMeasurementAttachment,
  resetMeasurementFactory,
} from '../../../../factories/measurement.factory'
import { createMockMeasurementRepository } from '../../../../mocks/measurement.repository.mock'
import { createMockMeasurementAttachmentRepository } from '../../../../mocks/measurement-attachment.repository.mock'

describe('GetAttachmentUseCase', () => {
  let useCase: GetAttachmentUseCase
  let mockMeasurementRepo: ReturnType<typeof createMockMeasurementRepository>
  let mockAttachmentRepo: ReturnType<typeof createMockMeasurementAttachmentRepository>
  const uploadDir = '/uploads'

  beforeEach(() => {
    resetMeasurementFactory()
    mockMeasurementRepo = createMockMeasurementRepository()
    mockAttachmentRepo = createMockMeasurementAttachmentRepository()
    useCase = new GetAttachmentUseCase(mockMeasurementRepo, mockAttachmentRepo, uploadDir)
  })

  describe('execute - success scenarios', () => {
    it('should return attachment and file buffer when measurement and attachment exist', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const attachment = createMeasurementAttachment(42, {
        id: 1,
        filePath: '/uploads/measurements/42/test.pdf',
      })
      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setFindByIdResult(attachment)

      // Mock fs.readFile
      const mockFileContent = Buffer.from('test file content')
      const fsMock = {
        readFile: mock(async () => mockFileContent),
      }
      spyOn(await import('fs/promises'), 'readFile').mockImplementation(fsMock.readFile)

      // Act
      const result = await useCase.execute({ measurementId: 42, attachmentId: 1 })

      // Assert
      expect(result.attachment).toEqual(attachment)
      expect(result.fileBuffer).toEqual(mockFileContent)
    })

    it('should verify measurement exists before fetching attachment', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const attachment = createMeasurementAttachment(42, {
        id: 1,
        filePath: '/uploads/measurements/42/test.pdf',
      })
      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setFindByIdResult(attachment)

      const mockFileContent = Buffer.from('test content')
      spyOn(await import('fs/promises'), 'readFile').mockResolvedValue(mockFileContent)

      // Act
      await useCase.execute({ measurementId: 42, attachmentId: 1 })

      // Assert
      expect(mockMeasurementRepo.findById).toHaveBeenCalledWith(42)
      expect(mockAttachmentRepo.findById).toHaveBeenCalledWith(1)
    })
  })

  describe('execute - error scenarios', () => {
    it('should throw MeasurementNotFoundError when measurement does not exist', async () => {
      // Arrange
      mockMeasurementRepo._setFindByIdResult(null)

      // Act & Assert
      await expect(useCase.execute({ measurementId: 999, attachmentId: 1 })).rejects.toThrow(
        MeasurementNotFoundError
      )
    })

    it('should throw NotFoundError when attachment does not exist', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setFindByIdResult(null)

      // Act & Assert
      await expect(useCase.execute({ measurementId: 42, attachmentId: 999 })).rejects.toThrow(
        NotFoundError
      )
    })

    it('should throw NotFoundError when attachment belongs to different measurement', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const attachment = createMeasurementAttachment(99, { id: 1 }) // Different measurementId
      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setFindByIdResult(attachment)

      // Act & Assert
      await expect(useCase.execute({ measurementId: 42, attachmentId: 1 })).rejects.toThrow(
        NotFoundError
      )
    })

    it('should throw NotFoundError for path traversal attempt', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const attachment = createMeasurementAttachment(42, {
        id: 1,
        filePath: '/uploads/../../../etc/passwd', // Path traversal attempt
      })
      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setFindByIdResult(attachment)

      // Act & Assert
      await expect(useCase.execute({ measurementId: 42, attachmentId: 1 })).rejects.toThrow(
        NotFoundError
      )
    })

    it('should throw NotFoundError when file does not exist on disk', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const attachment = createMeasurementAttachment(42, {
        id: 1,
        filePath: '/uploads/measurements/42/nonexistent.pdf',
      })
      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setFindByIdResult(attachment)

      // Mock fs.readFile to throw ENOENT
      spyOn(await import('fs/promises'), 'readFile').mockRejectedValue(
        Object.assign(new Error('ENOENT'), { code: 'ENOENT' })
      )

      // Act & Assert
      await expect(useCase.execute({ measurementId: 42, attachmentId: 1 })).rejects.toThrow(
        NotFoundError
      )
    })
  })
})
