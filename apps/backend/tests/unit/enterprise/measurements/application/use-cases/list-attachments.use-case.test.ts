import { beforeEach, describe, expect, it } from 'bun:test'
import { ListAttachmentsUseCase } from '@/enterprise/measurements/application/use-cases/list-attachments.use-case'
import { MeasurementNotFoundError } from '@/enterprise/measurements/domain/errors/measurement.errors'
import {
  createMeasurement,
  createMeasurementAttachment,
  resetMeasurementFactory,
} from '../../../../factories/measurement.factory'
import { createMockMeasurementRepository } from '../../../../mocks/measurement.repository.mock'
import { createMockMeasurementAttachmentRepository } from '../../../../mocks/measurement-attachment.repository.mock'

describe('ListAttachmentsUseCase', () => {
  let useCase: ListAttachmentsUseCase
  let mockMeasurementRepo: ReturnType<typeof createMockMeasurementRepository>
  let mockAttachmentRepo: ReturnType<typeof createMockMeasurementAttachmentRepository>

  beforeEach(() => {
    resetMeasurementFactory()
    mockMeasurementRepo = createMockMeasurementRepository()
    mockAttachmentRepo = createMockMeasurementAttachmentRepository()
    useCase = new ListAttachmentsUseCase(mockMeasurementRepo, mockAttachmentRepo)
  })

  describe('execute - success scenarios', () => {
    it('should return attachments for a measurement', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const attachments = [
        createMeasurementAttachment(42, { id: 1, filename: 'file1.pdf' }),
        createMeasurementAttachment(42, { id: 2, filename: 'file2.jpg' }),
      ]
      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setFindByMeasurementIdResult(attachments)

      // Act
      const result = await useCase.execute({ measurementId: 42 })

      // Assert
      expect(result.attachments).toHaveLength(2)
      expect(result.attachments[0].filename).toBe('file1.pdf')
      expect(mockMeasurementRepo.findById).toHaveBeenCalledWith(42)
      expect(mockAttachmentRepo.findByMeasurementId).toHaveBeenCalledWith(42)
    })

    it('should return empty array when no attachments exist', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      mockMeasurementRepo._setFindByIdResult(measurement)
      mockAttachmentRepo._setFindByMeasurementIdResult([])

      // Act
      const result = await useCase.execute({ measurementId: 42 })

      // Assert
      expect(result.attachments).toEqual([])
    })
  })

  describe('execute - error scenarios', () => {
    it('should throw MeasurementNotFoundError when measurement does not exist', async () => {
      // Arrange
      mockMeasurementRepo._setFindByIdResult(null)

      // Act & Assert
      await expect(useCase.execute({ measurementId: 999 })).rejects.toThrow(
        MeasurementNotFoundError
      )
      expect(mockAttachmentRepo.findByMeasurementId).not.toHaveBeenCalled()
    })
  })
})
