import { beforeEach, describe, expect, it } from 'bun:test'
import { GetContractUseCase } from '@/enterprise/contracts/application/use-cases/get-contract.use-case'
import { ContractNotFoundError } from '@/enterprise/contracts/domain/errors/contract.errors'
import {
  createContractWithClient,
  resetContractFactory,
} from '../../../../factories/contract.factory'
import { createMockContractRepository } from '../../../../mocks/contract.repository.mock'

describe('GetContractUseCase', () => {
  let useCase: GetContractUseCase
  let mockRepo: ReturnType<typeof createMockContractRepository>

  beforeEach(() => {
    resetContractFactory()
    mockRepo = createMockContractRepository()
    useCase = new GetContractUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return contract with client when contract exists', async () => {
      // Arrange
      const expectedContract = createContractWithClient({ id: 123 })
      mockRepo._setFindByIdWithClientResult(expectedContract)

      // Act
      const result = await useCase.execute({ contractId: 123 })

      // Assert
      expect(result).toEqual(expectedContract)
      expect(mockRepo.findByIdWithClient).toHaveBeenCalledTimes(1)
      expect(mockRepo.findByIdWithClient).toHaveBeenCalledWith(123)
    })

    it('should throw ContractNotFoundError when contract does not exist', async () => {
      // Arrange
      mockRepo._setFindByIdWithClientResult(null)

      // Act & Assert
      await expect(useCase.execute({ contractId: 999 })).rejects.toThrow(ContractNotFoundError)
      expect(mockRepo.findByIdWithClient).toHaveBeenCalledTimes(1)
      expect(mockRepo.findByIdWithClient).toHaveBeenCalledWith(999)
    })

    it('should throw ContractNotFoundError with correct contractId in error', async () => {
      // Arrange
      mockRepo._setFindByIdWithClientResult(null)
      const contractId = 456

      // Act & Assert
      try {
        await useCase.execute({ contractId })
        expect(true).toBe(false) // Should not reach here
      } catch (error) {
        expect(error).toBeInstanceOf(ContractNotFoundError)
        expect((error as ContractNotFoundError).message).toContain(String(contractId))
      }
    })

    it('should return contract with all fields populated', async () => {
      // Arrange
      const now = new Date()
      const expectedContract = createContractWithClient({
        id: 789,
        contractNumber: 'CTR-2024-001',
        title: 'Full Contract',
        description: 'A complete contract',
        contractType: 'Transporte',
        clientId: 10,
        contractValue: '50000.00',
        totalQuantity: '5000.00',
        consumedQuantity: '1500.00',
        status: 'Ativo',
        progressPercentage: 30,
        startDate: now,
        endDate: new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000),
      })
      mockRepo._setFindByIdWithClientResult(expectedContract)

      // Act
      const result = await useCase.execute({ contractId: 789 })

      // Assert
      expect(result.id).toBe(789)
      expect(result.contractNumber).toBe('CTR-2024-001')
      expect(result.title).toBe('Full Contract')
      expect(result.description).toBe('A complete contract')
      expect(result.status).toBe('Ativo')
      expect(result.progressPercentage).toBe(30)
      expect(result.client).toBeDefined()
      expect(result.client?.id).toBe(10)
    })

    it('should return contract with null client when client not associated', async () => {
      // Arrange
      const contractWithNullClient = createContractWithClient({ id: 100 })
      contractWithNullClient.client = null
      mockRepo._setFindByIdWithClientResult(contractWithNullClient)

      // Act
      const result = await useCase.execute({ contractId: 100 })

      // Assert
      expect(result.id).toBe(100)
      expect(result.client).toBeNull()
    })
  })
})
