import { beforeEach, describe, expect, it } from 'bun:test'
import { ListMeasurementsByDriverUseCase } from '@/enterprise/measurements/application/use-cases/list-measurements-by-driver.use-case'
import {
  createMeasurement,
  createMeasurements,
  resetMeasurementFactory,
} from '../../../../factories/measurement.factory'
import { createMockMeasurementRepository } from '../../../../mocks/measurement.repository.mock'

describe('ListMeasurementsByDriverUseCase', () => {
  let useCase: ListMeasurementsByDriverUseCase
  let mockRepo: ReturnType<typeof createMockMeasurementRepository>

  beforeEach(() => {
    resetMeasurementFactory()
    mockRepo = createMockMeasurementRepository()
    useCase = new ListMeasurementsByDriverUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return measurements for a driver', async () => {
      // Arrange
      const driverId = 123
      const measurements = createMeasurements(3, { driverId })
      mockRepo._setFindByDriverIdResult(measurements)

      // Act
      const result = await useCase.execute({ driverId })

      // Assert
      expect(result.measurements).toHaveLength(3)
      expect(mockRepo.findByDriverId).toHaveBeenCalledTimes(1)
    })

    it('should return empty array when driver has no measurements', async () => {
      // Arrange
      mockRepo._setFindByDriverIdResult([])

      // Act
      const result = await useCase.execute({ driverId: 999 })

      // Assert
      expect(result.measurements).toEqual([])
    })

    it('should pass pagination options to repository', async () => {
      // Arrange
      const measurements = [createMeasurement({ driverId: 123 })]
      mockRepo._setFindByDriverIdResult(measurements)

      // Act
      await useCase.execute({
        driverId: 123,
        limit: 10,
        offset: 5,
      })

      // Assert
      expect(mockRepo.findByDriverId).toHaveBeenCalledWith(123, { limit: 10, offset: 5 })
    })
  })
})
