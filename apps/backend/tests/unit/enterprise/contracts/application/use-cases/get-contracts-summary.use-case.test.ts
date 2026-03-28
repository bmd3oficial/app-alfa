import { beforeEach, describe, expect, it } from 'bun:test'
import { GetContractsSummaryUseCase } from '@/enterprise/contracts/application/use-cases/get-contracts-summary.use-case'
import { createContractSummary, resetContractFactory } from '../../../../factories/contract.factory'
import { createMockContractRepository } from '../../../../mocks/contract.repository.mock'

describe('GetContractsSummaryUseCase', () => {
  let useCase: GetContractsSummaryUseCase
  let mockRepo: ReturnType<typeof createMockContractRepository>

  beforeEach(() => {
    resetContractFactory()
    mockRepo = createMockContractRepository()
    useCase = new GetContractsSummaryUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return contract summary statistics', async () => {
      // Arrange
      const expectedSummary = createContractSummary({
        total: 25,
        active: 15,
        inactive: 3,
        suspended: 2,
        closed: 4,
        expired: 1,
        totalValue: 500000,
        totalQuantity: 50000,
        consumedQuantity: 15000,
      })
      mockRepo._setGetSummaryResult(expectedSummary)

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result).toEqual(expectedSummary)
      expect(mockRepo.getSummary).toHaveBeenCalledTimes(1)
    })

    it('should return zero values when no contracts exist', async () => {
      // Arrange
      const emptySummary = createContractSummary({
        total: 0,
        active: 0,
        inactive: 0,
        suspended: 0,
        closed: 0,
        expired: 0,
        totalValue: 0,
        totalQuantity: 0,
        consumedQuantity: 0,
      })
      mockRepo._setGetSummaryResult(emptySummary)

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result.total).toBe(0)
      expect(result.active).toBe(0)
      expect(result.totalValue).toBe(0)
    })

    it('should return correct breakdown by status', async () => {
      // Arrange
      const summary = createContractSummary({
        total: 10,
        active: 5,
        inactive: 1,
        suspended: 1,
        closed: 2,
        expired: 1,
      })
      mockRepo._setGetSummaryResult(summary)

      // Act
      const result = await useCase.execute()

      // Assert
      expect(
        result.active + result.inactive + result.suspended + result.closed + result.expired
      ).toBe(result.total)
    })

    it('should handle large quantity values', async () => {
      // Arrange
      const largeSummary = createContractSummary({
        total: 1000,
        totalValue: 99999999.99,
        totalQuantity: 9999999.99,
        consumedQuantity: 5555555.55,
      })
      mockRepo._setGetSummaryResult(largeSummary)

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result.totalValue).toBe(99999999.99)
      expect(result.totalQuantity).toBe(9999999.99)
      expect(result.consumedQuantity).toBe(5555555.55)
    })

    it('should return summary with all fields populated', async () => {
      // Arrange
      const completeSummary = createContractSummary()
      mockRepo._setGetSummaryResult(completeSummary)

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result).toHaveProperty('total')
      expect(result).toHaveProperty('active')
      expect(result).toHaveProperty('inactive')
      expect(result).toHaveProperty('suspended')
      expect(result).toHaveProperty('closed')
      expect(result).toHaveProperty('expired')
      expect(result).toHaveProperty('totalValue')
      expect(result).toHaveProperty('totalQuantity')
      expect(result).toHaveProperty('consumedQuantity')
    })
  })
})
