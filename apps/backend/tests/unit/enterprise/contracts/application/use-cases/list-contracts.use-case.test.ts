import { beforeEach, describe, expect, it } from 'bun:test'
import { ListContractsUseCase } from '@/enterprise/contracts/application/use-cases/list-contracts.use-case'
import {
  createContractsWithClient,
  resetContractFactory,
} from '../../../../factories/contract.factory'
import { createMockContractRepository } from '../../../../mocks/contract.repository.mock'

describe('ListContractsUseCase', () => {
  let useCase: ListContractsUseCase
  let mockRepo: ReturnType<typeof createMockContractRepository>

  beforeEach(() => {
    resetContractFactory()
    mockRepo = createMockContractRepository()
    useCase = new ListContractsUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return contracts and total count', async () => {
      // Arrange
      const expectedContracts = createContractsWithClient(5)
      mockRepo._setFindAllResult(expectedContracts)
      mockRepo._setCountResult(5)

      // Act
      const result = await useCase.execute({})

      // Assert
      expect(result.contracts).toHaveLength(5)
      expect(result.total).toBe(5)
      expect(mockRepo.findAll).toHaveBeenCalledTimes(1)
      expect(mockRepo.count).toHaveBeenCalledTimes(1)
    })

    it('should return empty array when no contracts exist', async () => {
      // Arrange
      mockRepo._setFindAllResult([])
      mockRepo._setCountResult(0)

      // Act
      const result = await useCase.execute({})

      // Assert
      expect(result.contracts).toHaveLength(0)
      expect(result.total).toBe(0)
    })

    it('should pass pagination options to repository', async () => {
      // Arrange
      mockRepo._setFindAllResult([])
      mockRepo._setCountResult(0)

      // Act
      await useCase.execute({ limit: 10, offset: 20 })

      // Assert
      expect(mockRepo.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 10, offset: 20 })
      )
    })

    it('should pass search filter to repository', async () => {
      // Arrange
      mockRepo._setFindAllResult([])
      mockRepo._setCountResult(0)

      // Act
      await useCase.execute({ search: 'test contract' })

      // Assert
      expect(mockRepo.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'test contract' })
      )
      expect(mockRepo.count).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'test contract' })
      )
    })

    it('should pass status filter to repository', async () => {
      // Arrange
      mockRepo._setFindAllResult([])
      mockRepo._setCountResult(0)

      // Act
      await useCase.execute({ status: 'Ativo' })

      // Assert
      expect(mockRepo.findAll).toHaveBeenCalledWith(expect.objectContaining({ status: 'Ativo' }))
      expect(mockRepo.count).toHaveBeenCalledWith(expect.objectContaining({ status: 'Ativo' }))
    })

    it('should pass clientId filter to repository', async () => {
      // Arrange
      mockRepo._setFindAllResult([])
      mockRepo._setCountResult(0)

      // Act
      await useCase.execute({ clientId: 42 })

      // Assert
      expect(mockRepo.findAll).toHaveBeenCalledWith(expect.objectContaining({ clientId: 42 }))
      expect(mockRepo.count).toHaveBeenCalledWith(expect.objectContaining({ clientId: 42 }))
    })

    it('should call both findAll and count', async () => {
      // Arrange
      mockRepo._setFindAllResult([])
      mockRepo._setCountResult(0)

      // Act
      await useCase.execute({})

      // Assert - both methods should be called
      expect(mockRepo.findAll).toHaveBeenCalledTimes(1)
      expect(mockRepo.count).toHaveBeenCalledTimes(1)
    })

    it('should return correct total even when paginated', async () => {
      // Arrange
      const pageOfContracts = createContractsWithClient(10)
      mockRepo._setFindAllResult(pageOfContracts)
      mockRepo._setCountResult(100) // Total is more than page size

      // Act
      const result = await useCase.execute({ limit: 10, offset: 0 })

      // Assert
      expect(result.contracts).toHaveLength(10)
      expect(result.total).toBe(100)
    })
  })
})
