import { beforeEach, describe, expect, it } from 'bun:test'
import { DeleteMeasurementUseCase } from '@/enterprise/measurements/application/use-cases/delete-measurement.use-case'
import { MeasurementNotFoundError } from '@/enterprise/measurements/domain/errors/measurement.errors'
import {
  createMeasurement,
  resetMeasurementFactory,
} from '../../../../factories/measurement.factory'
import { createMockContractQuantityService } from '../../../../mocks/contract-quantity.service.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockMeasurementRepository } from '../../../../mocks/measurement.repository.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('DeleteMeasurementUseCase', () => {
  let useCase: DeleteMeasurementUseCase
  let mockMeasurementRepo: ReturnType<typeof createMockMeasurementRepository>
  let mockQuantityService: ReturnType<typeof createMockContractQuantityService>
  let mockUow: ReturnType<typeof createMockUnitOfWork>
  let mockEventBus: ReturnType<typeof createMockEventBus>

  beforeEach(() => {
    resetMeasurementFactory()

    mockMeasurementRepo = createMockMeasurementRepository()
    mockQuantityService = createMockContractQuantityService()
    mockUow = createMockUnitOfWork()
    mockEventBus = createMockEventBus()

    useCase = new DeleteMeasurementUseCase(
      mockMeasurementRepo,
      mockQuantityService,
      mockUow,
      mockEventBus
    )
  })

  describe('execute - success scenarios', () => {
    it('should delete measurement and recalculate contract', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        amountToPay: '200.00',
      })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)
      mockMeasurementRepo._setTxDeleteResult(true)

      // Act
      await useCase.execute({ measurementId: 42, userId: 'user-123' })

      // Assert
      expect(mockMeasurementRepo.txFindById).toHaveBeenCalledTimes(1)
      expect(mockMeasurementRepo.txDelete).toHaveBeenCalledTimes(1)
      expect(mockQuantityService.txRecalculate).toHaveBeenCalledTimes(1)
      expect(mockQuantityService._getTxRecalculateCalls()).toEqual([1])
    })

    it('should not recalculate contract when measurement has no contract', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({
        id: 42,
        contractId: null,
        amountToPay: '200.00',
      })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)
      mockMeasurementRepo._setTxDeleteResult(true)

      // Act
      await useCase.execute({ measurementId: 42, userId: 'user-123' })

      // Assert
      expect(mockQuantityService.txRecalculate).not.toHaveBeenCalled()
    })

    it('should publish MeasurementDeleted event', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        amountToPay: '200.00',
      })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)
      mockMeasurementRepo._setTxDeleteResult(true)

      // Act
      await useCase.execute({ measurementId: 42, userId: 'user-123' })

      // Assert
      const publishedEvents = mockEventBus._getPublishedEvents()
      expect(publishedEvents.length).toBe(1)
      expect(publishedEvents[0].eventName).toBe('measurement.deleted')
      expect(publishedEvents[0].aggregateId).toBe('42')
      expect(publishedEvents[0].payload).toMatchObject({
        measurementId: 42,
        contractId: 1,
        userId: 'user-123',
        amountToPay: '200.00',
      })
    })

    it('should execute within a transaction', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({ id: 42, contractId: 1 })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)
      mockMeasurementRepo._setTxDeleteResult(true)

      // Act
      await useCase.execute({ measurementId: 42, userId: 'user-123' })

      // Assert
      expect(mockUow._getTransactionCount()).toBe(1)
    })
  })

  describe('execute - error scenarios', () => {
    it('should throw MeasurementNotFoundError when measurement does not exist', async () => {
      // Arrange
      mockMeasurementRepo._setTxFindByIdResult(null)

      // Act & Assert
      await expect(useCase.execute({ measurementId: 999, userId: 'user-123' })).rejects.toThrow(
        MeasurementNotFoundError
      )

      expect(mockMeasurementRepo.txDelete).not.toHaveBeenCalled()
      expect(mockEventBus.publish).not.toHaveBeenCalled()
    })

    it('should throw MeasurementNotFoundError when delete fails', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({ id: 42, contractId: 1 })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)
      mockMeasurementRepo._setTxDeleteResult(false) // Delete fails

      // Act & Assert
      await expect(useCase.execute({ measurementId: 42, userId: 'user-123' })).rejects.toThrow(
        MeasurementNotFoundError
      )

      expect(mockEventBus.publish).not.toHaveBeenCalled()
    })
  })
})
