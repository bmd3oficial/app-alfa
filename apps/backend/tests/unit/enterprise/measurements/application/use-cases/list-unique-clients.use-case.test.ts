import { beforeEach, describe, expect, it } from 'bun:test'
import { ListUniqueClientsUseCase } from '@/enterprise/measurements/application/use-cases/list-unique-clients.use-case'
import { resetMeasurementFactory } from '../../../../factories/measurement.factory'
import { createMockMeasurementRepository } from '../../../../mocks/measurement.repository.mock'

describe('ListUniqueClientsUseCase', () => {
  let useCase: ListUniqueClientsUseCase
  let mockRepo: ReturnType<typeof createMockMeasurementRepository>

  beforeEach(() => {
    resetMeasurementFactory()
    mockRepo = createMockMeasurementRepository()
    useCase = new ListUniqueClientsUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return unique clients', async () => {
      // Arrange
      const clients = [{ value: 'Client A' }, { value: 'Client B' }, { value: 'Client C' }]
      mockRepo._setFindUniqueClientsResult(clients)

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result.clients).toHaveLength(3)
      expect(result.clients[0]).toEqual({ value: 'Client A' })
      expect(mockRepo.findUniqueClients).toHaveBeenCalledTimes(1)
    })

    it('should return empty array when no clients exist', async () => {
      // Arrange
      mockRepo._setFindUniqueClientsResult([])

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result.clients).toEqual([])
    })
  })
})
