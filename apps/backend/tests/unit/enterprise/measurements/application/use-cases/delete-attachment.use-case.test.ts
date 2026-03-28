import { beforeEach, describe, expect, it } from 'bun:test'
import { DeleteAttachmentUseCase } from '@/enterprise/measurements/application/use-cases/delete-attachment.use-case'
import { MeasurementNotFoundError } from '@/enterprise/measurements/domain/errors/measurement.errors'
import { NotFoundError } from '@/shared/errors/domain-error'
import {
  createMeasurement,
  createMeasurementAttachment,
  resetMeasurementFactory,
} from '../../../../factories/measurement.factory'
import { createMockMeasurementRepository } from '../../../../mocks/measurement.repository.mock'
import { createMockMeasurementAttachmentRepository } from '../../../../mocks/measurement-attachment.repository.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('DeleteAttachmentUseCase', () => {
  let useCase: DeleteAttachmentUseCase
  let mockMeasurementRepo: ReturnType<typeof createMockMeasurementRepository>
  let mockAttachmentRepo: ReturnType<typeof createMockMeasurementAttachmentRepository>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetMeasurementFactory()
    mockMeasurementRepo = createMockMeasurementRepository()
    mockAttachmentRepo = createMockMeasurementAttachmentRepository()
    mockUow = createMockUnitOfWork()
    useCase = new DeleteAttachmentUseCase(mockMeasurementRepo, mockAttachmentRepo, mockUow)
  })

  describe('execute - success scenarios', () => {
    it('should delete attachment when measurement and attachment exist', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const attachment = createMeasurementAttachment(42, { id: 1, filePath: '/tmp/test.pdf' })
      mockMeasurementRepo._setTxFindByIdResult(measurement)
      mockAttachmentRepo._setTxFindByIdResult(attachment)
      mockAttachmentRepo._setTxDeleteResult(true)

      // Act
      await useCase.execute({ measurementId: 42, attachmentId: 1 })

      // Assert
      expect(mockUow.transaction).toHaveBeenCalledTimes(1)
      expect(mockAttachmentRepo.txFindById).toHaveBeenCalled()
      expect(mockAttachmentRepo.txDelete).toHaveBeenCalled()
    })

    it('should use transaction to prevent TOCTOU race conditions', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const attachment = createMeasurementAttachment(42, { id: 1 })
      mockMeasurementRepo._setTxFindByIdResult(measurement)
      mockAttachmentRepo._setTxFindByIdResult(attachment)
      mockAttachmentRepo._setTxDeleteResult(true)

      // Act
      await useCase.execute({ measurementId: 42, attachmentId: 1 })

      // Assert
      expect(mockUow._getTransactionCount()).toBe(1)
    })
  })

  describe('execute - error scenarios', () => {
    it('should throw MeasurementNotFoundError when measurement does not exist', async () => {
      // Arrange
      mockMeasurementRepo._setTxFindByIdResult(null)

      // Act & Assert
      await expect(useCase.execute({ measurementId: 999, attachmentId: 1 })).rejects.toThrow(
        MeasurementNotFoundError
      )
    })

    it('should throw NotFoundError when attachment does not exist', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      mockMeasurementRepo._setTxFindByIdResult(measurement)
      mockAttachmentRepo._setTxFindByIdResult(null)

      // Act & Assert
      await expect(useCase.execute({ measurementId: 42, attachmentId: 999 })).rejects.toThrow(
        NotFoundError
      )
    })

    it('should throw NotFoundError when attachment belongs to different measurement', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const attachment = createMeasurementAttachment(99, { id: 1 }) // Different measurementId
      mockMeasurementRepo._setTxFindByIdResult(measurement)
      mockAttachmentRepo._setTxFindByIdResult(attachment)

      // Act & Assert
      await expect(useCase.execute({ measurementId: 42, attachmentId: 1 })).rejects.toThrow(
        NotFoundError
      )
    })

    it('should throw NotFoundError when txDelete returns false', async () => {
      // Arrange
      const measurement = createMeasurement({ id: 42 })
      const attachment = createMeasurementAttachment(42, { id: 1 })
      mockMeasurementRepo._setTxFindByIdResult(measurement)
      mockAttachmentRepo._setTxFindByIdResult(attachment)
      mockAttachmentRepo._setTxDeleteResult(false)

      // Act & Assert
      await expect(useCase.execute({ measurementId: 42, attachmentId: 1 })).rejects.toThrow(
        NotFoundError
      )
    })
  })
})
