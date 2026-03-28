import { beforeEach, describe, expect, it } from 'bun:test'
import { CreateContractUseCase } from '@/enterprise/contracts/application/use-cases/create-contract.use-case'
import {
  ContractNumberAlreadyExistsError,
  InvalidContractDatesError,
  InvalidUnitTypeError,
} from '@/enterprise/contracts/domain/errors/contract.errors'
import { createContract, resetContractFactory } from '../../../../factories/contract.factory'
import { createMockContractRepository } from '../../../../mocks/contract.repository.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('CreateContractUseCase', () => {
  let useCase: CreateContractUseCase
  let mockRepo: ReturnType<typeof createMockContractRepository>
  let mockUow: ReturnType<typeof createMockUnitOfWork>
  let mockEventBus: ReturnType<typeof createMockEventBus>

  beforeEach(() => {
    resetContractFactory()
    mockRepo = createMockContractRepository()
    mockUow = createMockUnitOfWork()
    mockEventBus = createMockEventBus()
    useCase = new CreateContractUseCase(mockRepo, mockUow, mockEventBus)
  })

  describe('execute', () => {
    it('should create contract successfully with valid input', async () => {
      // Arrange
      const expectedContract = createContract({ id: 1, title: 'New Contract' })
      mockRepo._setTxCreateResult(expectedContract)
      mockRepo._setTxFindByContractNumberResult(null) // No duplicate

      const input = {
        title: 'New Contract',
        clientId: 1,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        userId: 'user-123',
      }

      // Act
      const result = await useCase.execute(input)

      // Assert
      expect(result).toEqual(expectedContract)
      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockRepo.txCreate).toHaveBeenCalledTimes(1)
    })

    it('should publish contract.created event on success', async () => {
      // Arrange
      const expectedContract = createContract({ id: 42, title: 'Event Test' })
      mockRepo._setTxCreateResult(expectedContract)
      mockRepo._setTxFindByContractNumberResult(null)

      const input = {
        title: 'Event Test',
        clientId: 1,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        userId: 'user-123',
      }

      // Act
      await useCase.execute(input)

      // Assert
      const events = mockEventBus._getPublishedEvents()
      expect(events).toHaveLength(1)
      expect(events[0].eventName).toBe('contract.created')
      expect(events[0].payload).toMatchObject({
        contractId: 42,
        title: 'Event Test',
      })
    })

    it('should throw ContractNumberAlreadyExistsError when contract number is duplicate', async () => {
      // Arrange
      const existingContract = createContract({ contractNumber: 'CTR-001' })
      mockRepo._setTxFindByContractNumberResult(existingContract)

      const input = {
        title: 'New Contract',
        contractNumber: 'CTR-001',
        clientId: 1,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        userId: 'user-123',
      }

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(ContractNumberAlreadyExistsError)
      expect(mockRepo.txCreate).not.toHaveBeenCalled()
    })

    it('should throw InvalidUnitTypeError for invalid unit type', async () => {
      // Arrange
      const input = {
        title: 'New Contract',
        clientId: 1,
        unitType: 'INVALID_TYPE',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        userId: 'user-123',
      }

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(InvalidUnitTypeError)
      expect(mockRepo.txCreate).not.toHaveBeenCalled()
    })

    it('should accept valid unit types', async () => {
      // Arrange
      const validUnitTypes = ['TONELADA', 'FIXO', 'VIAGEM']

      for (const unitType of validUnitTypes) {
        resetContractFactory()
        mockRepo._reset()
        mockEventBus._reset()

        const expectedContract = createContract({ unitType })
        mockRepo._setTxCreateResult(expectedContract)
        mockRepo._setTxFindByContractNumberResult(null)

        const input = {
          title: 'New Contract',
          clientId: 1,
          unitType,
          startDate: new Date('2024-01-01'),
          endDate: new Date('2024-12-31'),
          userId: 'user-123',
        }

        // Act
        const result = await useCase.execute(input)

        // Assert
        expect(result.unitType).toBe(unitType)
      }
    })

    it('should throw InvalidContractDatesError when endDate is before startDate', async () => {
      // Arrange
      const input = {
        title: 'New Contract',
        clientId: 1,
        startDate: new Date('2024-12-31'),
        endDate: new Date('2024-01-01'), // Before startDate
        userId: 'user-123',
      }

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(InvalidContractDatesError)
      expect(mockRepo.txCreate).not.toHaveBeenCalled()
    })

    it('should throw InvalidContractDatesError when endDate equals startDate', async () => {
      // Arrange
      const sameDate = new Date('2024-06-15')
      const input = {
        title: 'New Contract',
        clientId: 1,
        startDate: sameDate,
        endDate: sameDate, // Same as startDate
        userId: 'user-123',
      }

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(InvalidContractDatesError)
    })

    it('should accept string dates and parse them correctly', async () => {
      // Arrange
      const expectedContract = createContract()
      mockRepo._setTxCreateResult(expectedContract)
      mockRepo._setTxFindByContractNumberResult(null)

      const input = {
        title: 'New Contract',
        clientId: 1,
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        userId: 'user-123',
      }

      // Act
      const result = await useCase.execute(input)

      // Assert
      expect(result).toBeDefined()
      expect(mockRepo.txCreate).toHaveBeenCalledTimes(1)
    })

    it('should allow contract number to be null', async () => {
      // Arrange - use factory with null contractNumber override
      const expectedContract = createContract({
        id: 1,
        contractNumber: null,
        title: 'Contract Without Number',
        description: null,
        contractType: null,
        clientId: 1,
        contractValue: null,
        monthlyValue: null,
        unitType: null,
        totalQuantity: null,
        consumedQuantity: '0.00',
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
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        signingDate: null,
        status: 'Ativo',
        progressPercentage: 0,
        paymentTerms: null,
        deliveryTerms: null,
        billingFrequency: null,
        observations: null,
        contractConditions: null,
        renewalTerms: null,
        notificationCount: 0,
        alertDaysBeforeExpiry: null,
        autoRenewal: null,
        renewalPeriodMonths: null,
        userId: 'user-123',
      })
      mockRepo._setTxCreateResult(expectedContract)

      const input = {
        title: 'Contract Without Number',
        clientId: 1,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        userId: 'user-123',
        // No contractNumber
      }

      // Act
      const result = await useCase.execute(input)

      // Assert
      expect(result.contractNumber).toBeNull()
      expect(mockRepo.txFindByContractNumber).not.toHaveBeenCalled()
    })

    it('should pass signingDate to repository when provided', async () => {
      // Arrange
      const expectedContract = createContract()
      mockRepo._setTxCreateResult(expectedContract)
      mockRepo._setTxFindByContractNumberResult(null)

      const input = {
        title: 'New Contract',
        clientId: 1,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        signingDate: new Date('2023-12-15'),
        userId: 'user-123',
      }

      // Act
      await useCase.execute(input)

      // Assert
      expect(mockRepo.txCreate).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          signingDate: expect.any(Date),
        })
      )
    })

    it('should create contract with all optional fields', async () => {
      // Arrange
      const expectedContract = createContract()
      mockRepo._setTxCreateResult(expectedContract)
      mockRepo._setTxFindByContractNumberResult(null)

      const input = {
        title: 'Full Contract',
        description: 'A detailed description',
        contractType: 'Transporte',
        clientId: 1,
        contractNumber: 'CTR-FULL-001',
        contractValue: '100000.00',
        monthlyValue: '10000.00',
        unitType: 'TONELADA',
        totalQuantity: '5000.00',
        unitPrice: '20.00',
        pricePerTon: '20.00',
        issRate: '5.00',
        irRate: '1.50',
        localColeta: 'Location A',
        valorDisposicao: '100.00',
        valorCobrado: '200.00',
        valorViagem: '300.00',
        valorKmRodado: '2.50',
        aliquota: '0.10',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        signingDate: new Date('2023-12-15'),
        status: 'Ativo' as const,
        paymentTerms: '30 dias',
        deliveryTerms: 'FOB',
        billingFrequency: 'Mensal',
        observations: 'Some observations',
        contractConditions: 'Terms and conditions',
        renewalTerms: 'Auto-renewal after 12 months',
        alertDaysBeforeExpiry: 30,
        autoRenewal: true,
        renewalPeriodMonths: 12,
        userId: 'user-123',
      }

      // Act
      const result = await useCase.execute(input)

      // Assert
      expect(result).toBeDefined()
      expect(mockRepo.txCreate).toHaveBeenCalledTimes(1)
    })
  })
})
