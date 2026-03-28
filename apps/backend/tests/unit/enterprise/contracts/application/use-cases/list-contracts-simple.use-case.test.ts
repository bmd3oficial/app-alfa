import { beforeEach, describe, expect, it } from 'bun:test'
import { ListContractsSimpleUseCase } from '@/enterprise/contracts/application/use-cases/list-contracts-simple.use-case'
import { createContractSimple, resetContractFactory } from '../../../../factories/contract.factory'
import { createMockContractRepository } from '../../../../mocks/contract.repository.mock'

describe('ListContractsSimpleUseCase', () => {
  let useCase: ListContractsSimpleUseCase
  let mockRepo: ReturnType<typeof createMockContractRepository>

  beforeEach(() => {
    resetContractFactory()
    mockRepo = createMockContractRepository()
    useCase = new ListContractsSimpleUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return simplified contracts list', async () => {
      // Arrange
      const simpleContracts = [
        createContractSimple({ id: 1, title: 'Contract A' }),
        createContractSimple({ id: 2, title: 'Contract B' }),
        createContractSimple({ id: 3, title: 'Contract C' }),
      ]
      mockRepo._setFindAllSimpleResult(simpleContracts)

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result).toHaveLength(3)
      expect(mockRepo.findAllSimple).toHaveBeenCalledTimes(1)
    })

    it('should return empty array when no contracts exist', async () => {
      // Arrange
      mockRepo._setFindAllSimpleResult([])

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result).toHaveLength(0)
    })

    it('should return only essential fields', async () => {
      // Arrange
      const simpleContract = createContractSimple({
        id: 42,
        contractNumber: 'CTR-001',
        title: 'Test Contract',
        clientId: 10,
        status: 'Ativo',
      })
      mockRepo._setFindAllSimpleResult([simpleContract])

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result[0]).toEqual({
        id: 42,
        contractNumber: 'CTR-001',
        title: 'Test Contract',
        clientId: 10,
        status: 'Ativo',
      })
    })

    it('should return contracts with all valid statuses', async () => {
      // Arrange
      const contractsWithStatuses = [
        createContractSimple({ id: 1, status: 'Ativo' }),
        createContractSimple({ id: 2, status: 'Inativo' }),
        createContractSimple({ id: 3, status: 'Suspenso' }),
        createContractSimple({ id: 4, status: 'Encerrado' }),
        createContractSimple({ id: 5, status: 'Vencido' }),
      ]
      mockRepo._setFindAllSimpleResult(contractsWithStatuses)

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result).toHaveLength(5)
      expect(result.map((c) => c.status)).toEqual([
        'Ativo',
        'Inativo',
        'Suspenso',
        'Encerrado',
        'Vencido',
      ])
    })

    it('should handle contracts with null contractNumber', async () => {
      // Arrange - explicitly set contractNumber to null in override
      resetContractFactory() // Reset to ensure consistent state
      const contractWithNullNumber = {
        id: 1,
        contractNumber: null,
        title: 'No Number Contract',
        clientId: 1,
        status: 'Ativo' as const,
      }
      mockRepo._setFindAllSimpleResult([contractWithNullNumber])

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result[0].contractNumber).toBeNull()
      expect(result[0].title).toBe('No Number Contract')
    })
  })
})
