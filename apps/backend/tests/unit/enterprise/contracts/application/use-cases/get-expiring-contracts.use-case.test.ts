import { beforeEach, describe, expect, it } from 'bun:test'
import { GetExpiringContractsUseCase } from '@/enterprise/contracts/application/use-cases/get-expiring-contracts.use-case'
import {
  createExpiringContract,
  resetContractFactory,
} from '../../../../factories/contract.factory'
import { createMockContractRepository } from '../../../../mocks/contract.repository.mock'

describe('GetExpiringContractsUseCase', () => {
  let useCase: GetExpiringContractsUseCase
  let mockRepo: ReturnType<typeof createMockContractRepository>

  beforeEach(() => {
    resetContractFactory()
    mockRepo = createMockContractRepository()
    useCase = new GetExpiringContractsUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return contracts expiring within default threshold (30 days)', async () => {
      // Arrange
      const expiringContracts = [
        createExpiringContract({ id: 1, daysRemaining: 5 }),
        createExpiringContract({ id: 2, daysRemaining: 15 }),
        createExpiringContract({ id: 3, daysRemaining: 28 }),
      ]
      mockRepo._setGetExpiringContractsResult(expiringContracts)

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result).toHaveLength(3)
      expect(mockRepo.getExpiringContracts).toHaveBeenCalledWith(30)
    })

    it('should use custom threshold when provided', async () => {
      // Arrange
      mockRepo._setGetExpiringContractsResult([])

      // Act
      await useCase.execute({ daysThreshold: 60 })

      // Assert
      expect(mockRepo.getExpiringContracts).toHaveBeenCalledWith(60)
    })

    it('should return empty array when no contracts are expiring', async () => {
      // Arrange
      mockRepo._setGetExpiringContractsResult([])

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result).toHaveLength(0)
    })

    it('should return contracts with daysRemaining field', async () => {
      // Arrange
      const expiringContracts = [
        createExpiringContract({ id: 1, daysRemaining: 10 }),
        createExpiringContract({ id: 2, daysRemaining: 25 }),
      ]
      mockRepo._setGetExpiringContractsResult(expiringContracts)

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result[0].daysRemaining).toBe(10)
      expect(result[1].daysRemaining).toBe(25)
    })

    it('should return contracts with client information', async () => {
      // Arrange
      const expiringContract = createExpiringContract(
        { id: 1, clientId: 42 },
        { razaoSocial: 'Test Company', cnpj: '12.345.678/0001-90' }
      )
      mockRepo._setGetExpiringContractsResult([expiringContract])

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result[0].client).toBeDefined()
      expect(result[0].client?.razaoSocial).toBe('Test Company')
      expect(result[0].client?.cnpj).toBe('12.345.678/0001-90')
    })

    it('should handle contracts with zero days remaining', async () => {
      // Arrange
      const expiringToday = createExpiringContract({ id: 1, daysRemaining: 0 })
      mockRepo._setGetExpiringContractsResult([expiringToday])

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result[0].daysRemaining).toBe(0)
    })

    it('should handle small threshold', async () => {
      // Arrange
      mockRepo._setGetExpiringContractsResult([])

      // Act
      await useCase.execute({ daysThreshold: 1 })

      // Assert
      expect(mockRepo.getExpiringContracts).toHaveBeenCalledWith(1)
    })

    it('should handle large threshold', async () => {
      // Arrange
      mockRepo._setGetExpiringContractsResult([])

      // Act
      await useCase.execute({ daysThreshold: 365 })

      // Assert
      expect(mockRepo.getExpiringContracts).toHaveBeenCalledWith(365)
    })

    it('should order contracts by daysRemaining', async () => {
      // Arrange - return in order (repository should handle ordering)
      const expiringContracts = [
        createExpiringContract({ id: 1, daysRemaining: 1 }),
        createExpiringContract({ id: 2, daysRemaining: 7 }),
        createExpiringContract({ id: 3, daysRemaining: 14 }),
        createExpiringContract({ id: 4, daysRemaining: 30 }),
      ]
      mockRepo._setGetExpiringContractsResult(expiringContracts)

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result).toHaveLength(4)
      // Verify ordering is preserved from repository
      expect(result[0].daysRemaining).toBeLessThanOrEqual(result[1].daysRemaining)
      expect(result[1].daysRemaining).toBeLessThanOrEqual(result[2].daysRemaining)
      expect(result[2].daysRemaining).toBeLessThanOrEqual(result[3].daysRemaining)
    })
  })
})
