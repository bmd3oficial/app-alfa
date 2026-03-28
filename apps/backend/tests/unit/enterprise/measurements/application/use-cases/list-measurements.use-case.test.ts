import { beforeEach, describe, expect, it } from 'bun:test'
import { ListMeasurementsUseCase } from '@/enterprise/measurements/application/use-cases/list-measurements.use-case'
import { ValidationError } from '@/shared/errors/domain-error'
import {
  createMeasurement,
  createMeasurements,
  resetMeasurementFactory,
} from '../../../../factories/measurement.factory'
import { createMockMeasurementRepository } from '../../../../mocks/measurement.repository.mock'

describe('ListMeasurementsUseCase', () => {
  let useCase: ListMeasurementsUseCase
  let mockRepo: ReturnType<typeof createMockMeasurementRepository>

  beforeEach(() => {
    resetMeasurementFactory()
    mockRepo = createMockMeasurementRepository()
    useCase = new ListMeasurementsUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return measurements and total count', async () => {
      // Arrange
      const measurements = createMeasurements(3)
      mockRepo._setFindAllWithFiltersResult(measurements)
      mockRepo._setCountResult(3)

      // Act
      const result = await useCase.execute({})

      // Assert
      expect(result.measurements).toHaveLength(3)
      expect(result.total).toBe(3)
      expect(mockRepo.findAllWithFilters).toHaveBeenCalledTimes(1)
      expect(mockRepo.count).toHaveBeenCalledTimes(1)
    })

    it('should pass filter options to repository', async () => {
      // Arrange
      mockRepo._setFindAllWithFiltersResult([])
      mockRepo._setCountResult(0)

      // Act
      await useCase.execute({
        limit: 10,
        offset: 5,
        status: 'Aprovado',
        client: 'Acme',
        driver: 'John',
        search: 'ticket-123',
        contractDateFrom: '2024-01-01',
        contractDateTo: '2024-12-31',
      })

      // Assert
      expect(mockRepo.findAllWithFilters).toHaveBeenCalledWith({
        limit: 10,
        offset: 5,
        status: 'Aprovado',
        client: 'Acme',
        driver: 'John',
        search: 'ticket-123',
        contractDateFrom: '2024-01-01',
        contractDateTo: '2024-12-31',
      })
      expect(mockRepo.count).toHaveBeenCalledWith({
        status: 'Aprovado',
        client: 'Acme',
        driver: 'John',
        search: 'ticket-123',
        contractDateFrom: '2024-01-01',
        contractDateTo: '2024-12-31',
      })
    })

    it('should not pass limit and offset to count', async () => {
      // Arrange
      mockRepo._setFindAllWithFiltersResult([])
      mockRepo._setCountResult(100)

      // Act
      await useCase.execute({ limit: 10, offset: 20 })

      // Assert
      expect(mockRepo.count).toHaveBeenCalledWith({
        status: undefined,
        client: undefined,
        driver: undefined,
        search: undefined,
        contractDateFrom: undefined,
        contractDateTo: undefined,
      })
    })

    it('should return empty array when no measurements exist', async () => {
      // Arrange
      mockRepo._setFindAllWithFiltersResult([])
      mockRepo._setCountResult(0)

      // Act
      const result = await useCase.execute({})

      // Assert
      expect(result.measurements).toHaveLength(0)
      expect(result.total).toBe(0)
    })

    it('should filter by status', async () => {
      // Arrange
      const approvedMeasurements = [
        createMeasurement({ status: 'Aprovado' }),
        createMeasurement({ status: 'Aprovado' }),
      ]
      mockRepo._setFindAllWithFiltersResult(approvedMeasurements)
      mockRepo._setCountResult(2)

      // Act
      const result = await useCase.execute({ status: 'Aprovado' })

      // Assert
      expect(result.measurements).toHaveLength(2)
      expect(result.measurements.every((m) => m.status === 'Aprovado')).toBe(true)
      expect(mockRepo.findAllWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'Aprovado' })
      )
    })

    it('should pass search parameter to repository', async () => {
      // Arrange
      const searchResults = [
        createMeasurement({ client: 'Acme Corp' }),
        createMeasurement({ driver: 'John Acme' }),
      ]
      mockRepo._setFindAllWithFiltersResult(searchResults)
      mockRepo._setCountResult(2)

      // Act
      const result = await useCase.execute({ search: 'Acme' })

      // Assert
      expect(result.measurements).toHaveLength(2)
      expect(result.total).toBe(2)
      expect(mockRepo.findAllWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'Acme' })
      )
      expect(mockRepo.count).toHaveBeenCalledWith(expect.objectContaining({ search: 'Acme' }))
    })

    it('should filter by client name', async () => {
      // Arrange
      const clientMeasurements = [
        createMeasurement({ client: 'Acme Corp' }),
        createMeasurement({ client: 'Acme Industries' }),
      ]
      mockRepo._setFindAllWithFiltersResult(clientMeasurements)
      mockRepo._setCountResult(2)

      // Act
      const result = await useCase.execute({ client: 'Acme' })

      // Assert
      expect(result.measurements).toHaveLength(2)
      expect(mockRepo.findAllWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({ client: 'Acme' })
      )
    })

    it('should filter by driver name', async () => {
      // Arrange
      const driverMeasurements = [createMeasurement({ driver: 'John Doe' })]
      mockRepo._setFindAllWithFiltersResult(driverMeasurements)
      mockRepo._setCountResult(1)

      // Act
      const result = await useCase.execute({ driver: 'John' })

      // Assert
      expect(result.measurements).toHaveLength(1)
      expect(mockRepo.findAllWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({ driver: 'John' })
      )
    })

    it('should filter by date range', async () => {
      // Arrange
      const dateMeasurements = [
        createMeasurement({ contractDate: '2024-06-15' }),
        createMeasurement({ contractDate: '2024-06-20' }),
      ]
      mockRepo._setFindAllWithFiltersResult(dateMeasurements)
      mockRepo._setCountResult(2)

      // Act
      const result = await useCase.execute({
        contractDateFrom: '2024-06-01',
        contractDateTo: '2024-06-30',
      })

      // Assert
      expect(result.measurements).toHaveLength(2)
      expect(mockRepo.findAllWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          contractDateFrom: '2024-06-01',
          contractDateTo: '2024-06-30',
        })
      )
    })

    it('should combine multiple filters', async () => {
      // Arrange
      const filteredMeasurements = [
        createMeasurement({ status: 'Aprovado', client: 'Acme', driver: 'John' }),
      ]
      mockRepo._setFindAllWithFiltersResult(filteredMeasurements)
      mockRepo._setCountResult(1)

      // Act
      const result = await useCase.execute({
        status: 'Aprovado',
        client: 'Acme',
        driver: 'John',
      })

      // Assert
      expect(result.measurements).toHaveLength(1)
      expect(mockRepo.findAllWithFilters).toHaveBeenCalledWith({
        limit: undefined,
        offset: undefined,
        status: 'Aprovado',
        client: 'Acme',
        driver: 'John',
        search: undefined,
        contractDateFrom: undefined,
        contractDateTo: undefined,
      })
    })

    it('should execute repository calls in parallel', async () => {
      // Arrange
      const measurements = createMeasurements(5)
      mockRepo._setFindAllWithFiltersResult(measurements)
      mockRepo._setCountResult(50)

      // Act
      const result = await useCase.execute({ limit: 5, offset: 0 })

      // Assert
      expect(result.measurements).toHaveLength(5)
      expect(result.total).toBe(50) // Total is higher than returned (paginated)
      expect(mockRepo.findAllWithFilters).toHaveBeenCalledTimes(1)
      expect(mockRepo.count).toHaveBeenCalledTimes(1)
    })

    it('should handle pagination correctly', async () => {
      // Arrange
      const page2Measurements = createMeasurements(10)
      mockRepo._setFindAllWithFiltersResult(page2Measurements)
      mockRepo._setCountResult(100)

      // Act
      const result = await useCase.execute({ limit: 10, offset: 10 })

      // Assert
      expect(result.measurements).toHaveLength(10)
      expect(result.total).toBe(100)
      expect(mockRepo.findAllWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 10, offset: 10 })
      )
    })

    it('should handle all measurement statuses', async () => {
      // Test each status
      const statuses = ['Em Aberto', 'Aprovado', 'Rejeitado', 'Finalizado'] as const

      for (const status of statuses) {
        mockRepo._reset()
        mockRepo._setFindAllWithFiltersResult([createMeasurement({ status })])
        mockRepo._setCountResult(1)

        const result = await useCase.execute({ status })

        expect(result.measurements[0].status).toBe(status)
        expect(mockRepo.findAllWithFilters).toHaveBeenCalledWith(
          expect.objectContaining({ status })
        )
      }
    })

    it('should throw ValidationError when contractDateFrom is after contractDateTo', async () => {
      // Arrange
      mockRepo._setFindAllWithFiltersResult([])
      mockRepo._setCountResult(0)

      // Act & Assert
      await expect(
        useCase.execute({
          contractDateFrom: '2024-12-31',
          contractDateTo: '2024-01-01',
        })
      ).rejects.toThrow(ValidationError)
    })

    it('should include field name in ValidationError for invalid date range', async () => {
      // Arrange
      mockRepo._setFindAllWithFiltersResult([])
      mockRepo._setCountResult(0)

      // Act & Assert
      try {
        await useCase.execute({
          contractDateFrom: '2024-12-31',
          contractDateTo: '2024-01-01',
        })
        expect(true).toBe(false) // Should not reach here
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationError)
        expect((error as ValidationError).field).toBe('contractDateFrom')
        expect((error as ValidationError).message).toContain('contractDateFrom')
        expect((error as ValidationError).message).toContain('contractDateTo')
      }
    })

    it('should allow equal dates for contractDateFrom and contractDateTo', async () => {
      // Arrange
      const measurements = [createMeasurement({ contractDate: '2024-06-15' })]
      mockRepo._setFindAllWithFiltersResult(measurements)
      mockRepo._setCountResult(1)

      // Act
      const result = await useCase.execute({
        contractDateFrom: '2024-06-15',
        contractDateTo: '2024-06-15',
      })

      // Assert
      expect(result.measurements).toHaveLength(1)
      expect(mockRepo.findAllWithFilters).toHaveBeenCalledTimes(1)
    })

    it('should allow only contractDateFrom without contractDateTo', async () => {
      // Arrange
      const measurements = [createMeasurement({ contractDate: '2024-06-15' })]
      mockRepo._setFindAllWithFiltersResult(measurements)
      mockRepo._setCountResult(1)

      // Act
      const result = await useCase.execute({
        contractDateFrom: '2024-06-01',
      })

      // Assert
      expect(result.measurements).toHaveLength(1)
      expect(mockRepo.findAllWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          contractDateFrom: '2024-06-01',
          contractDateTo: undefined,
        })
      )
    })

    it('should allow only contractDateTo without contractDateFrom', async () => {
      // Arrange
      const measurements = [createMeasurement({ contractDate: '2024-06-15' })]
      mockRepo._setFindAllWithFiltersResult(measurements)
      mockRepo._setCountResult(1)

      // Act
      const result = await useCase.execute({
        contractDateTo: '2024-06-30',
      })

      // Assert
      expect(result.measurements).toHaveLength(1)
      expect(mockRepo.findAllWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          contractDateFrom: undefined,
          contractDateTo: '2024-06-30',
        })
      )
    })
  })
})
