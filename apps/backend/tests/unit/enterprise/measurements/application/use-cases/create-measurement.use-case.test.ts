import { beforeEach, describe, expect, it } from 'bun:test'
import { ContractNotFoundError } from '@/enterprise/contracts/domain/errors/contract.errors'
import { CreateMeasurementUseCase } from '@/enterprise/measurements/application/use-cases/create-measurement.use-case'
import {
  InvalidContractTypeError,
  NegativeDistanceError,
} from '@/enterprise/measurements/domain/errors/calculation.errors'
import { ValidationError } from '@/shared/errors/domain-error'
import { createContract, resetContractFactory } from '../../../../factories/contract.factory'
import {
  createMeasurement,
  resetMeasurementFactory,
} from '../../../../factories/measurement.factory'
import { createMockContractRepository } from '../../../../mocks/contract.repository.mock'
import { createMockContractQuantityService } from '../../../../mocks/contract-quantity.service.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockMeasurementRepository } from '../../../../mocks/measurement.repository.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('CreateMeasurementUseCase', () => {
  let useCase: CreateMeasurementUseCase
  let mockMeasurementRepo: ReturnType<typeof createMockMeasurementRepository>
  let mockContractRepo: ReturnType<typeof createMockContractRepository>
  let mockQuantityService: ReturnType<typeof createMockContractQuantityService>
  let mockUow: ReturnType<typeof createMockUnitOfWork>
  let mockEventBus: ReturnType<typeof createMockEventBus>

  const validInput = {
    contractId: 1,
    userId: 'user-123',
    client: 'Test Client',
    driver: 'Test Driver',
    plate: 'ABC-1234',
    contractDate: '2024-01-15',
    netWeight: '10.50',
  }

  beforeEach(() => {
    resetMeasurementFactory()
    resetContractFactory()

    mockMeasurementRepo = createMockMeasurementRepository()
    mockContractRepo = createMockContractRepository()
    mockQuantityService = createMockContractQuantityService()
    mockUow = createMockUnitOfWork()
    mockEventBus = createMockEventBus()

    useCase = new CreateMeasurementUseCase(
      mockMeasurementRepo,
      mockContractRepo,
      mockQuantityService,
      mockUow,
      mockEventBus
    )
  })

  describe('execute - success scenarios', () => {
    it('should create measurement with TONELADA contract type', async () => {
      // Arrange
      const contract = createContract({
        id: 1,
        unitType: 'TONELADA',
        pricePerTon: '20.00',
        issRate: '5.00',
        irRate: '1.50',
      })
      mockContractRepo._setTxFindByIdResult(contract)

      const expectedMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        userId: 'user-123',
        client: 'Test Client',
        driver: 'Test Driver',
        plate: 'ABC-1234',
        contractDate: '2024-01-15',
        netWeight: '10.50',
        amountToPay: '210.00', // 10.50 * 20.00
        iss: '10.50', // 210.00 * 5% = 10.50
        ir: '3.15', // 210.00 * 1.5% = 3.15
      })
      mockMeasurementRepo._setTxCreateResult(expectedMeasurement)

      // Act
      const result = await useCase.execute(validInput)

      // Assert
      expect(result.id).toBe(42)
      expect(result.contractId).toBe(1)
      expect(result.client).toBe('Test Client')
      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockContractRepo.txFindById).toHaveBeenCalledTimes(1)
      expect(mockMeasurementRepo.txCreate).toHaveBeenCalledTimes(1)
      expect(mockQuantityService.txRecalculate).toHaveBeenCalledTimes(1)
      expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
    })

    it('should create measurement with FIXO contract type', async () => {
      // Arrange
      const contract = createContract({
        id: 1,
        unitType: 'FIXO',
        valorKmRodado: '2.50',
        issRate: '5.00',
        irRate: '1.50',
      })
      mockContractRepo._setTxFindByIdResult(contract)

      const fixoInput = {
        ...validInput,
        netWeight: undefined,
        kmInicial: '1000.00',
        kmFinal: '1100.00', // 100 km * 2.50 = 250.00
      }

      const expectedMeasurement = createMeasurement({
        id: 43,
        contractId: 1,
        kmInicial: '1000.00',
        kmFinal: '1100.00',
        amountToPay: '250.00',
      })
      mockMeasurementRepo._setTxCreateResult(expectedMeasurement)

      // Act
      const result = await useCase.execute(fixoInput)

      // Assert
      expect(result.id).toBe(43)
      expect(mockMeasurementRepo.txCreate).toHaveBeenCalledTimes(1)
    })

    it('should create measurement with VIAGEM contract type', async () => {
      // Arrange
      const contract = createContract({
        id: 1,
        unitType: 'VIAGEM',
        valorViagem: '500.00',
        issRate: '5.00',
        irRate: '1.50',
      })
      mockContractRepo._setTxFindByIdResult(contract)

      const viagemInput = {
        ...validInput,
        netWeight: undefined,
      }

      const expectedMeasurement = createMeasurement({
        id: 44,
        contractId: 1,
        amountToPay: '500.00',
      })
      mockMeasurementRepo._setTxCreateResult(expectedMeasurement)

      // Act
      const result = await useCase.execute(viagemInput)

      // Assert
      expect(result.id).toBe(44)
      expect(mockMeasurementRepo.txCreate).toHaveBeenCalledTimes(1)
    })

    it('should publish MeasurementCreated event', async () => {
      // Arrange
      const contract = createContract({ id: 1, unitType: 'TONELADA', pricePerTon: '20.00' })
      mockContractRepo._setTxFindByIdResult(contract)

      const expectedMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        userId: 'user-123',
        client: 'Test Client',
        driver: 'Test Driver',
        amountToPay: '210.00',
      })
      mockMeasurementRepo._setTxCreateResult(expectedMeasurement)

      // Act
      await useCase.execute(validInput)

      // Assert
      const publishedEvents = mockEventBus._getPublishedEvents()
      expect(publishedEvents.length).toBe(1)
      expect(publishedEvents[0].eventName).toBe('measurement.created')
      expect(publishedEvents[0].aggregateId).toBe('42')
      expect(publishedEvents[0].payload).toMatchObject({
        measurementId: 42,
        contractId: 1,
        userId: 'user-123',
        client: 'Test Client',
        driver: 'Test Driver',
        amountToPay: '210.00',
      })
    })

    it('should recalculate contract consumed quantity', async () => {
      // Arrange
      const contract = createContract({ id: 5, unitType: 'TONELADA', pricePerTon: '20.00' })
      mockContractRepo._setTxFindByIdResult(contract)

      const expectedMeasurement = createMeasurement({ id: 42, contractId: 5 })
      mockMeasurementRepo._setTxCreateResult(expectedMeasurement)

      // Act
      await useCase.execute({ ...validInput, contractId: 5 })

      // Assert
      expect(mockQuantityService._getTxRecalculateCalls()).toEqual([5])
    })

    it('should accept optional driverId', async () => {
      // Arrange
      const contract = createContract({ id: 1, unitType: 'TONELADA', pricePerTon: '20.00' })
      mockContractRepo._setTxFindByIdResult(contract)

      const expectedMeasurement = createMeasurement({ id: 42, driverId: 99 })
      mockMeasurementRepo._setTxCreateResult(expectedMeasurement)

      const inputWithDriver = { ...validInput, driverId: 99 }

      // Act
      const result = await useCase.execute(inputWithDriver)

      // Assert
      expect(result.driverId).toBe(99)
    })

    it('should accept optional observations', async () => {
      // Arrange
      const contract = createContract({ id: 1, unitType: 'TONELADA', pricePerTon: '20.00' })
      mockContractRepo._setTxFindByIdResult(contract)

      const expectedMeasurement = createMeasurement({ id: 42, observations: 'Test notes' })
      mockMeasurementRepo._setTxCreateResult(expectedMeasurement)

      const inputWithObservations = { ...validInput, observations: 'Test notes' }

      // Act
      const result = await useCase.execute(inputWithObservations)

      // Assert
      expect(result.observations).toBe('Test notes')
    })
  })

  describe('execute - validation errors', () => {
    it('should throw ValidationError when contractId is missing', async () => {
      // Arrange
      const invalidInput = { ...validInput, contractId: 0 }

      // Act & Assert
      await expect(useCase.execute(invalidInput as any)).rejects.toThrow(ValidationError)
    })

    it('should throw ValidationError when userId is missing', async () => {
      // Arrange
      const invalidInput = { ...validInput, userId: '' }

      // Act & Assert
      await expect(useCase.execute(invalidInput)).rejects.toThrow(ValidationError)
    })

    it('should throw ValidationError when client is empty', async () => {
      // Arrange
      const invalidInput = { ...validInput, client: '' }

      // Act & Assert
      await expect(useCase.execute(invalidInput)).rejects.toThrow(ValidationError)
    })

    it('should throw ValidationError when client is whitespace only', async () => {
      // Arrange
      const invalidInput = { ...validInput, client: '   ' }

      // Act & Assert
      await expect(useCase.execute(invalidInput)).rejects.toThrow(ValidationError)
    })

    it('should throw ValidationError when driver is empty', async () => {
      // Arrange
      const invalidInput = { ...validInput, driver: '' }

      // Act & Assert
      await expect(useCase.execute(invalidInput)).rejects.toThrow(ValidationError)
    })

    it('should throw ValidationError when plate is empty', async () => {
      // Arrange
      const invalidInput = { ...validInput, plate: '' }

      // Act & Assert
      await expect(useCase.execute(invalidInput)).rejects.toThrow(ValidationError)
    })

    it('should throw ValidationError when contractDate is empty', async () => {
      // Arrange
      const invalidInput = { ...validInput, contractDate: '' }

      // Act & Assert
      await expect(useCase.execute(invalidInput)).rejects.toThrow(ValidationError)
    })

    it('should throw ValidationError when contractDate has invalid format', async () => {
      // Arrange
      const invalidInput = { ...validInput, contractDate: '15/01/2024' }

      // Act & Assert
      await expect(useCase.execute(invalidInput)).rejects.toThrow(ValidationError)
    })
  })

  describe('execute - business rule errors', () => {
    it('should throw ContractNotFoundError when contract does not exist', async () => {
      // Arrange
      mockContractRepo._setTxFindByIdResult(null)

      // Act & Assert
      await expect(useCase.execute(validInput)).rejects.toThrow(ContractNotFoundError)
      expect(mockMeasurementRepo.txCreate).not.toHaveBeenCalled()
      expect(mockQuantityService.txRecalculate).not.toHaveBeenCalled()
      expect(mockEventBus.publish).not.toHaveBeenCalled()
    })

    it('should throw InvalidContractTypeError when contract type is invalid', async () => {
      // Arrange
      const contract = createContract({ id: 1, unitType: 'INVALID' as any })
      mockContractRepo._setTxFindByIdResult(contract)

      // Act & Assert
      await expect(useCase.execute(validInput)).rejects.toThrow(InvalidContractTypeError)
    })

    it('should throw NegativeDistanceError when kmFinal < kmInicial for FIXO type', async () => {
      // Arrange
      const contract = createContract({
        id: 1,
        unitType: 'FIXO',
        valorKmRodado: '2.50',
      })
      mockContractRepo._setTxFindByIdResult(contract)

      const fixoInput = {
        ...validInput,
        netWeight: undefined,
        kmInicial: '1000.00',
        kmFinal: '900.00', // Less than inicial
      }

      // Act & Assert
      await expect(useCase.execute(fixoInput)).rejects.toThrow(NegativeDistanceError)
    })
  })

  describe('transaction behavior', () => {
    it('should execute all operations within a single transaction', async () => {
      // Arrange
      const contract = createContract({ id: 1, unitType: 'TONELADA', pricePerTon: '20.00' })
      mockContractRepo._setTxFindByIdResult(contract)

      const expectedMeasurement = createMeasurement({ id: 42 })
      mockMeasurementRepo._setTxCreateResult(expectedMeasurement)

      // Act
      await useCase.execute(validInput)

      // Assert
      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockUow.transaction).toHaveBeenCalledTimes(1)
    })

    it('should not publish event if transaction fails', async () => {
      // Arrange
      const contract = createContract({ id: 1, unitType: 'TONELADA', pricePerTon: '20.00' })
      mockContractRepo._setTxFindByIdResult(contract)

      // Simulate txCreate throwing an error
      mockMeasurementRepo._setTxCreateResult(null as any)

      // Act & Assert
      await expect(useCase.execute(validInput)).rejects.toThrow()
      expect(mockEventBus.publish).not.toHaveBeenCalled()
    })
  })
})
