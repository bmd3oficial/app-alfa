import { beforeEach, describe, expect, it } from 'bun:test'
import { DeleteContractUseCase } from '@/enterprise/contracts/application/use-cases/delete-contract.use-case'
import { ContractNotFoundError } from '@/enterprise/contracts/domain/errors/contract.errors'
import { createContract, resetContractFactory } from '../../../../factories/contract.factory'
import { createMockContractRepository } from '../../../../mocks/contract.repository.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('DeleteContractUseCase', () => {
  let useCase: DeleteContractUseCase
  let mockRepo: ReturnType<typeof createMockContractRepository>
  let mockUow: ReturnType<typeof createMockUnitOfWork>
  let mockEventBus: ReturnType<typeof createMockEventBus>

  beforeEach(() => {
    resetContractFactory()
    mockRepo = createMockContractRepository()
    mockUow = createMockUnitOfWork()
    mockEventBus = createMockEventBus()
    useCase = new DeleteContractUseCase(mockRepo, mockUow, mockEventBus)
  })

  describe('execute', () => {
    it('should delete contract successfully', async () => {
      // Arrange
      const existingContract = createContract({ id: 1, contractNumber: 'CTR-001' })
      mockRepo._setTxFindByIdResult(existingContract)
      mockRepo._setTxDeleteResult(true)

      const input = {
        contractId: 1,
        userId: 'user-123',
      }

      // Act
      const result = await useCase.execute(input)

      // Assert
      expect(result.deleted).toBe(true)
      expect(result.contractId).toBe(1)
      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockRepo.txDelete).toHaveBeenCalledTimes(1)
      expect(mockRepo.txDelete).toHaveBeenCalledWith(expect.anything(), 1)
    })

    it('should publish contract.deleted event on success', async () => {
      // Arrange
      const existingContract = createContract({ id: 42, contractNumber: 'CTR-042' })
      mockRepo._setTxFindByIdResult(existingContract)
      mockRepo._setTxDeleteResult(true)

      const input = {
        contractId: 42,
        userId: 'user-123',
      }

      // Act
      await useCase.execute(input)

      // Assert
      const events = mockEventBus._getPublishedEvents()
      expect(events).toHaveLength(1)
      expect(events[0].eventName).toBe('contract.deleted')
      expect(events[0].payload).toMatchObject({
        contractId: 42,
        contractNumber: 'CTR-042',
        userId: 'user-123',
      })
    })

    it('should throw ContractNotFoundError when contract does not exist', async () => {
      // Arrange
      mockRepo._setTxFindByIdResult(null)

      const input = {
        contractId: 999,
        userId: 'user-123',
      }

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(ContractNotFoundError)
      expect(mockRepo.txDelete).not.toHaveBeenCalled()
      expect(mockEventBus._getPublishedEvents()).toHaveLength(0)
    })

    it('should include correct contractId in ContractNotFoundError', async () => {
      // Arrange
      mockRepo._setTxFindByIdResult(null)

      const input = {
        contractId: 777,
        userId: 'user-123',
      }

      // Act & Assert
      try {
        await useCase.execute(input)
        expect(true).toBe(false) // Should not reach here
      } catch (error) {
        expect(error).toBeInstanceOf(ContractNotFoundError)
        expect((error as ContractNotFoundError).message).toContain('777')
      }
    })

    it('should return deleted false when delete operation fails', async () => {
      // Arrange
      const existingContract = createContract({ id: 1 })
      mockRepo._setTxFindByIdResult(existingContract)
      mockRepo._setTxDeleteResult(false)

      const input = {
        contractId: 1,
        userId: 'user-123',
      }

      // Act
      const result = await useCase.execute(input)

      // Assert
      expect(result.deleted).toBe(false)
      expect(result.contractId).toBe(1)
    })

    it('should handle contract with null contractNumber in event', async () => {
      // Arrange - use factory with null contractNumber override
      const existingContract = createContract({
        id: 1,
        contractNumber: null,
        title: 'Test Contract',
        description: null,
        contractType: null,
        clientId: 1,
        contractValue: null,
        monthlyValue: null,
        unitType: null,
        totalQuantity: null,
        consumedQuantity: null,
        unitPrice: null,
        pricePerTon: null,
        issRate: null,
        irRate: null,
        localColeta: null,
        valorDisposicao: null,
        valorCobrado: null,
        valorViagem: null,
        valorKmRodado: null,
        aliquota: null,
        signingDate: null,
        status: 'Ativo',
        progressPercentage: null,
        paymentTerms: null,
        deliveryTerms: null,
        billingFrequency: null,
        observations: null,
        contractConditions: null,
        renewalTerms: null,
        notificationCount: null,
        alertDaysBeforeExpiry: null,
        autoRenewal: null,
        renewalPeriodMonths: null,
        userId: 'user-123',
      })
      mockRepo._setTxFindByIdResult(existingContract)
      mockRepo._setTxDeleteResult(true)

      const input = {
        contractId: 1,
        userId: 'user-123',
      }

      // Act
      await useCase.execute(input)

      // Assert
      const events = mockEventBus._getPublishedEvents()
      expect(events[0].payload).toMatchObject({
        contractId: 1,
        contractNumber: null,
      })
    })

    it('should execute within a transaction', async () => {
      // Arrange
      const existingContract = createContract({ id: 1 })
      mockRepo._setTxFindByIdResult(existingContract)
      mockRepo._setTxDeleteResult(true)

      const input = {
        contractId: 1,
        userId: 'user-123',
      }

      // Act
      await useCase.execute(input)

      // Assert
      expect(mockUow._getTransactionCount()).toBe(1)
      // Both txFindById and txDelete should be called with transaction context
      expect(mockRepo.txFindById).toHaveBeenCalledTimes(1)
      expect(mockRepo.txDelete).toHaveBeenCalledTimes(1)
    })
  })
})
