import { beforeEach, describe, expect, it } from 'bun:test'
import { ListUniquePlatesUseCase } from '@/enterprise/measurements/application/use-cases/list-unique-plates.use-case'
import { resetMeasurementFactory } from '../../../../factories/measurement.factory'
import { createMockMeasurementRepository } from '../../../../mocks/measurement.repository.mock'

describe('ListUniquePlatesUseCase', () => {
  let useCase: ListUniquePlatesUseCase
  let mockRepo: ReturnType<typeof createMockMeasurementRepository>

  beforeEach(() => {
    resetMeasurementFactory()
    mockRepo = createMockMeasurementRepository()
    useCase = new ListUniquePlatesUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return unique plates', async () => {
      // Arrange
      const plates = [{ value: 'ABC-1234' }, { value: 'DEF-5678' }, { value: 'GHI-9012' }]
      mockRepo._setFindUniquePlatesResult(plates)

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result.plates).toHaveLength(3)
      expect(result.plates[0]).toEqual({ value: 'ABC-1234' })
      expect(mockRepo.findUniquePlates).toHaveBeenCalledTimes(1)
    })

    it('should return empty array when no plates exist', async () => {
      // Arrange
      mockRepo._setFindUniquePlatesResult([])

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result.plates).toEqual([])
    })
  })
})
