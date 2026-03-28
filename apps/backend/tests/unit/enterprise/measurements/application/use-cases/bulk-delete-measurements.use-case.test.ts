import { beforeEach, describe, expect, it } from 'bun:test'
import { BulkDeleteMeasurementsUseCase } from '@/enterprise/measurements/application/use-cases/bulk-delete-measurements.use-case'
import { ValidationError } from '@/shared/errors/domain-error'
import {
  createMeasurement,
  resetMeasurementFactory,
} from '../../../../factories/measurement.factory'
import { createMockContractQuantityService } from '../../../../mocks/contract-quantity.service.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockMeasurementRepository } from '../../../../mocks/measurement.repository.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('BulkDeleteMeasurementsUseCase', () => {
  let useCase: BulkDeleteMeasurementsUseCase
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

    useCase = new BulkDeleteMeasurementsUseCase(
      mockMeasurementRepo,
      mockQuantityService,
      mockUow,
      mockEventBus
    )
  })

  describe('execute - success scenarios', () => {
    it('should delete multiple measurements and recalculate contracts', async () => {
      // Arrange
      const measurement1 = createMeasurement({ id: 1, contractId: 100 })
      const measurement2 = createMeasurement({ id: 2, contractId: 100 })
      const measurement3 = createMeasurement({ id: 3, contractId: 200 })

      mockMeasurementRepo._setTxFindByIdResults([measurement1, measurement2, measurement3])
      mockMeasurementRepo._setTxDeleteManyResult([1, 2, 3])

      // Act
      const result = await useCase.execute({
        measurementIds: [1, 2, 3],
        userId: 'user-123',
      })

      // Assert
      expect(result.deletedIds).toEqual([1, 2, 3])
      expect(result.deletedCount).toBe(3)
      expect(mockMeasurementRepo.txDeleteMany).toHaveBeenCalledTimes(1)
      // Should recalculate both contracts (100 and 200)
      expect(mockQuantityService.txRecalculate).toHaveBeenCalledTimes(2)
      const recalculateCalls = mockQuantityService._getTxRecalculateCalls()
      expect(recalculateCalls).toContain(100)
      expect(recalculateCalls).toContain(200)
    })

    it('should publish MeasurementDeleted event for each deleted measurement', async () => {
      // Arrange
      const measurement1 = createMeasurement({ id: 1, contractId: 100, amountToPay: '100.00' })
      const measurement2 = createMeasurement({ id: 2, contractId: 100, amountToPay: '200.00' })

      mockMeasurementRepo._setTxFindByIdResults([measurement1, measurement2])
      mockMeasurementRepo._setTxDeleteManyResult([1, 2])

      // Act
      await useCase.execute({
        measurementIds: [1, 2],
        userId: 'user-123',
      })

      // Assert
      const publishedEvents = mockEventBus._getPublishedEvents()
      expect(publishedEvents.length).toBe(2)
      expect(publishedEvents[0].eventName).toBe('measurement.deleted')
      expect(publishedEvents[0].aggregateId).toBe('1')
      expect(publishedEvents[1].eventName).toBe('measurement.deleted')
      expect(publishedEvents[1].aggregateId).toBe('2')
    })

    it('should skip non-existent measurements', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({ id: 1, contractId: 100 })

      // First call returns the existing, second returns null
      mockMeasurementRepo._setTxFindByIdResults([existingMeasurement, null])
      mockMeasurementRepo._setTxDeleteManyResult([1])

      // Act
      const result = await useCase.execute({
        measurementIds: [1, 999],
        userId: 'user-123',
      })

      // Assert
      expect(result.deletedIds).toEqual([1])
      expect(result.deletedCount).toBe(1)
    })

    it('should return empty result when all measurements do not exist', async () => {
      // Arrange
      mockMeasurementRepo._setTxFindByIdResults([null, null])

      // Act
      const result = await useCase.execute({
        measurementIds: [999, 888],
        userId: 'user-123',
      })

      // Assert
      expect(result.deletedIds).toEqual([])
      expect(result.deletedCount).toBe(0)
      expect(mockMeasurementRepo.txDeleteMany).not.toHaveBeenCalled()
      expect(mockQuantityService.txRecalculate).not.toHaveBeenCalled()
      expect(mockEventBus.publish).not.toHaveBeenCalled()
    })

    it('should not recalculate contracts for measurements without contract', async () => {
      // Arrange
      const measurementWithContract = createMeasurement({ id: 1, contractId: 100 })
      const measurementWithoutContract = createMeasurement({ id: 2, contractId: null })

      mockMeasurementRepo._setTxFindByIdResults([
        measurementWithContract,
        measurementWithoutContract,
      ])
      mockMeasurementRepo._setTxDeleteManyResult([1, 2])

      // Act
      await useCase.execute({
        measurementIds: [1, 2],
        userId: 'user-123',
      })

      // Assert - only contract 100 should be recalculated
      expect(mockQuantityService.txRecalculate).toHaveBeenCalledTimes(1)
      expect(mockQuantityService._getTxRecalculateCalls()).toEqual([100])
    })

    it('should execute within a single transaction', async () => {
      // Arrange
      const measurement1 = createMeasurement({ id: 1, contractId: 100 })
      const measurement2 = createMeasurement({ id: 2, contractId: 200 })

      mockMeasurementRepo._setTxFindByIdResults([measurement1, measurement2])
      mockMeasurementRepo._setTxDeleteManyResult([1, 2])

      // Act
      await useCase.execute({
        measurementIds: [1, 2],
        userId: 'user-123',
      })

      // Assert
      expect(mockUow._getTransactionCount()).toBe(1)
    })
  })

  describe('execute - validation errors', () => {
    it('should throw ValidationError when measurementIds is empty', async () => {
      // Act & Assert
      await expect(useCase.execute({ measurementIds: [], userId: 'user-123' })).rejects.toThrow(
        ValidationError
      )

      expect(mockMeasurementRepo.txFindById).not.toHaveBeenCalled()
    })

    it('should throw ValidationError when measurementIds exceeds maximum (100)', async () => {
      // Arrange
      const tooManyIds = Array.from({ length: 101 }, (_, i) => i + 1)

      // Act & Assert
      await expect(
        useCase.execute({ measurementIds: tooManyIds, userId: 'user-123' })
      ).rejects.toThrow(ValidationError)

      expect(mockMeasurementRepo.txFindById).not.toHaveBeenCalled()
    })

    it('should accept exactly 100 measurements', async () => {
      // Arrange
      const maxIds = Array.from({ length: 100 }, (_, i) => i + 1)
      const measurements = maxIds.map((id) => createMeasurement({ id, contractId: null }))

      mockMeasurementRepo._setTxFindByIdResults(measurements)
      mockMeasurementRepo._setTxDeleteManyResult(maxIds)

      // Act
      const result = await useCase.execute({
        measurementIds: maxIds,
        userId: 'user-123',
      })

      // Assert
      expect(result.deletedCount).toBe(100)
    })
  })
})
