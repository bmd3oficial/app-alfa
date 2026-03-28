import { beforeEach, describe, expect, it } from 'bun:test'
import { UpdateContractUseCase } from '@/enterprise/contracts/application/use-cases/update-contract.use-case'
import {
  ConsumedQuantityNotEditableError,
  ContractNotFoundError,
  ContractNumberAlreadyExistsError,
  InvalidContractDatesError,
  InvalidUnitTypeError,
} from '@/enterprise/contracts/domain/errors/contract.errors'
import { createContract, resetContractFactory } from '../../../../factories/contract.factory'
import { createMockContractRepository } from '../../../../mocks/contract.repository.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('UpdateContractUseCase', () => {
  let useCase: UpdateContractUseCase
  let mockRepo: ReturnType<typeof createMockContractRepository>
  let mockUow: ReturnType<typeof createMockUnitOfWork>
  let mockEventBus: ReturnType<typeof createMockEventBus>

  beforeEach(() => {
    resetContractFactory()
    mockRepo = createMockContractRepository()
    mockUow = createMockUnitOfWork()
    mockEventBus = createMockEventBus()
    useCase = new UpdateContractUseCase(mockRepo, mockUow, mockEventBus)
  })

  describe('execute', () => {
    it('should update contract successfully', async () => {
      // Arrange
      const existingContract = createContract({ id: 1, title: 'Old Title' })
      const updatedContract = createContract({ id: 1, title: 'New Title' })
      mockRepo._setTxFindByIdResult(existingContract)
      mockRepo._setTxUpdateResult(updatedContract)

      const input = {
        contractId: 1,
        data: { title: 'New Title' },
        userId: 'user-123',
      }

      // Act
      const result = await useCase.execute(input)

      // Assert
      expect(result.title).toBe('New Title')
      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockRepo.txUpdate).toHaveBeenCalledTimes(1)
    })

    it('should publish contract.updated event on success', async () => {
      // Arrange
      const existingContract = createContract({ id: 42 })
      const updatedContract = createContract({ id: 42, title: 'Updated' })
      mockRepo._setTxFindByIdResult(existingContract)
      mockRepo._setTxUpdateResult(updatedContract)

      const input = {
        contractId: 42,
        data: { title: 'Updated' },
        userId: 'user-123',
      }

      // Act
      await useCase.execute(input)

      // Assert
      const events = mockEventBus._getPublishedEvents()
      expect(events).toHaveLength(1)
      expect(events[0].eventName).toBe('contract.updated')
      expect(events[0].payload).toMatchObject({
        contractId: 42,
        userId: 'user-123',
      })
    })

    it('should throw ContractNotFoundError when contract does not exist', async () => {
      // Arrange
      mockRepo._setTxFindByIdResult(null)

      const input = {
        contractId: 999,
        data: { title: 'New Title' },
        userId: 'user-123',
      }

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(ContractNotFoundError)
      expect(mockRepo.txUpdate).not.toHaveBeenCalled()
    })

    it('should throw ConsumedQuantityNotEditableError when trying to update consumedQuantity', async () => {
      // Arrange
      const existingContract = createContract({ id: 1 })
      mockRepo._setTxFindByIdResult(existingContract)

      const input = {
        contractId: 1,
        data: { consumedQuantity: '500.00' },
        userId: 'user-123',
      }

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(ConsumedQuantityNotEditableError)
      expect(mockRepo.txUpdate).not.toHaveBeenCalled()
    })

    it('should throw InvalidUnitTypeError for invalid unit type', async () => {
      // Arrange
      const existingContract = createContract({ id: 1 })
      mockRepo._setTxFindByIdResult(existingContract)

      const input = {
        contractId: 1,
        data: { unitType: 'INVALID_TYPE' },
        userId: 'user-123',
      }

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(InvalidUnitTypeError)
      expect(mockRepo.txUpdate).not.toHaveBeenCalled()
    })

    it('should throw ContractNumberAlreadyExistsError when changing to existing number', async () => {
      // Arrange
      const existingContract = createContract({ id: 1, contractNumber: 'CTR-001' })
      const otherContract = createContract({ id: 2, contractNumber: 'CTR-002' })
      mockRepo._setTxFindByIdResult(existingContract)
      mockRepo._setTxFindByContractNumberResult(otherContract) // Another contract has this number

      const input = {
        contractId: 1,
        data: { contractNumber: 'CTR-002' },
        userId: 'user-123',
      }

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(ContractNumberAlreadyExistsError)
      expect(mockRepo.txUpdate).not.toHaveBeenCalled()
    })

    it('should allow keeping the same contract number', async () => {
      // Arrange
      const existingContract = createContract({ id: 1, contractNumber: 'CTR-001' })
      const updatedContract = createContract({ id: 1, contractNumber: 'CTR-001', title: 'Updated' })
      mockRepo._setTxFindByIdResult(existingContract)
      mockRepo._setTxUpdateResult(updatedContract)

      const input = {
        contractId: 1,
        data: { contractNumber: 'CTR-001', title: 'Updated' },
        userId: 'user-123',
      }

      // Act
      const result = await useCase.execute(input)

      // Assert
      expect(result.contractNumber).toBe('CTR-001')
      // Should not check for duplicates when keeping same number
      expect(mockRepo.txFindByContractNumber).not.toHaveBeenCalled()
    })

    it('should throw InvalidContractDatesError when updating dates with invalid range', async () => {
      // Arrange
      const existingContract = createContract({
        id: 1,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
      })
      mockRepo._setTxFindByIdResult(existingContract)

      const input = {
        contractId: 1,
        data: { endDate: new Date('2023-12-31') }, // Before existing startDate
        userId: 'user-123',
      }

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(InvalidContractDatesError)
    })

    it('should validate dates when both startDate and endDate are updated', async () => {
      // Arrange
      const existingContract = createContract({ id: 1 })
      mockRepo._setTxFindByIdResult(existingContract)

      const input = {
        contractId: 1,
        data: {
          startDate: new Date('2024-12-31'),
          endDate: new Date('2024-01-01'), // Before new startDate
        },
        userId: 'user-123',
      }

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(InvalidContractDatesError)
    })

    it('should update only provided fields', async () => {
      // Arrange
      const existingContract = createContract({
        id: 1,
        title: 'Original Title',
        description: 'Original Description',
      })
      const updatedContract = createContract({
        id: 1,
        title: 'New Title',
        description: 'Original Description',
      })
      mockRepo._setTxFindByIdResult(existingContract)
      mockRepo._setTxUpdateResult(updatedContract)

      const input = {
        contractId: 1,
        data: { title: 'New Title' }, // Only updating title
        userId: 'user-123',
      }

      // Act
      await useCase.execute(input)

      // Assert
      expect(mockRepo.txUpdate).toHaveBeenCalledWith(
        expect.anything(),
        1,
        expect.objectContaining({ title: 'New Title' })
      )
    })

    it('should handle updating contract status', async () => {
      // Arrange
      const existingContract = createContract({ id: 1, status: 'Ativo' })
      const updatedContract = createContract({ id: 1, status: 'Suspenso' })
      mockRepo._setTxFindByIdResult(existingContract)
      mockRepo._setTxUpdateResult(updatedContract)

      const input = {
        contractId: 1,
        data: { status: 'Suspenso' as const },
        userId: 'user-123',
      }

      // Act
      const result = await useCase.execute(input)

      // Assert
      expect(result.status).toBe('Suspenso')
    })

    it('should throw ContractNotFoundError when txUpdate returns null', async () => {
      // Arrange
      const existingContract = createContract({ id: 1 })
      mockRepo._setTxFindByIdResult(existingContract)
      mockRepo._setTxUpdateResult(null) // Simulate update failure

      const input = {
        contractId: 1,
        data: { title: 'New Title' },
        userId: 'user-123',
      }

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(ContractNotFoundError)
    })

    it('should accept string dates and parse them correctly', async () => {
      // Arrange
      const existingContract = createContract({ id: 1 })
      const updatedContract = createContract({ id: 1 })
      mockRepo._setTxFindByIdResult(existingContract)
      mockRepo._setTxUpdateResult(updatedContract)

      const input = {
        contractId: 1,
        data: {
          startDate: '2024-06-01',
          endDate: '2025-05-31',
        },
        userId: 'user-123',
      }

      // Act
      const result = await useCase.execute(input)

      // Assert
      expect(result).toBeDefined()
      expect(mockRepo.txUpdate).toHaveBeenCalledTimes(1)
    })
  })
})
