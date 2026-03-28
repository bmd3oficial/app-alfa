import { beforeEach, describe, expect, it } from 'bun:test'
import { ListUniqueDriversUseCase } from '@/enterprise/measurements/application/use-cases/list-unique-drivers.use-case'
import { resetMeasurementFactory } from '../../../../factories/measurement.factory'
import { createMockMeasurementRepository } from '../../../../mocks/measurement.repository.mock'

describe('ListUniqueDriversUseCase', () => {
  let useCase: ListUniqueDriversUseCase
  let mockRepo: ReturnType<typeof createMockMeasurementRepository>

  beforeEach(() => {
    resetMeasurementFactory()
    mockRepo = createMockMeasurementRepository()
    useCase = new ListUniqueDriversUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return unique drivers', async () => {
      // Arrange
      const drivers = [
        { driverId: 1, driver: 'Driver A' },
        { driverId: 2, driver: 'Driver B' },
        { driverId: null, driver: 'Driver C' },
      ]
      mockRepo._setFindUniqueDriversResult(drivers)

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result.drivers).toHaveLength(3)
      expect(result.drivers[0]).toEqual({ driverId: 1, driver: 'Driver A' })
      expect(mockRepo.findUniqueDrivers).toHaveBeenCalledTimes(1)
    })

    it('should return empty array when no drivers exist', async () => {
      // Arrange
      mockRepo._setFindUniqueDriversResult([])

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result.drivers).toEqual([])
    })
  })
})
