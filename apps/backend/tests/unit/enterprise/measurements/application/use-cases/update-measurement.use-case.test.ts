import { beforeEach, describe, expect, it } from 'bun:test'
import { ContractNotFoundError } from '@/enterprise/contracts/domain/errors/contract.errors'
import { UpdateMeasurementUseCase } from '@/enterprise/measurements/application/use-cases/update-measurement.use-case'
import { NegativeDistanceError } from '@/enterprise/measurements/domain/errors/calculation.errors'
import { MeasurementNotFoundError } from '@/enterprise/measurements/domain/errors/measurement.errors'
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

describe('UpdateMeasurementUseCase', () => {
  let useCase: UpdateMeasurementUseCase
  let mockMeasurementRepo: ReturnType<typeof createMockMeasurementRepository>
  let mockContractRepo: ReturnType<typeof createMockContractRepository>
  let mockQuantityService: ReturnType<typeof createMockContractQuantityService>
  let mockUow: ReturnType<typeof createMockUnitOfWork>
  let mockEventBus: ReturnType<typeof createMockEventBus>

  beforeEach(() => {
    resetMeasurementFactory()
    resetContractFactory()

    mockMeasurementRepo = createMockMeasurementRepository()
    mockContractRepo = createMockContractRepository()
    mockQuantityService = createMockContractQuantityService()
    mockUow = createMockUnitOfWork()
    mockEventBus = createMockEventBus()

    useCase = new UpdateMeasurementUseCase(
      mockMeasurementRepo,
      mockContractRepo,
      mockQuantityService,
      mockUow,
      mockEventBus
    )
  })

  describe('execute - success scenarios', () => {
    it('should update measurement without recalculation when only metadata changes', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        observations: 'Old notes',
      })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)

      const updatedMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        observations: 'New notes',
      })
      mockMeasurementRepo._setTxUpdateResult(updatedMeasurement)

      // Act
      const result = await useCase.execute({
        measurementId: 42,
        userId: 'user-123',
        data: { observations: 'New notes' },
      })

      // Assert
      expect(result.observations).toBe('New notes')
      expect(mockMeasurementRepo.txUpdate).toHaveBeenCalledTimes(1)
      expect(mockContractRepo.txFindById).not.toHaveBeenCalled() // No recalculation needed
      expect(mockQuantityService.txRecalculate).toHaveBeenCalledTimes(1) // Always recalculate contract
      expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
    })

    it('should recalculate amounts when netWeight changes', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        netWeight: '10.00',
        amountToPay: '200.00',
      })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)

      const contract = createContract({
        id: 1,
        unitType: 'TONELADA',
        pricePerTon: '20.00',
        issRate: '5.00',
        irRate: '1.50',
      })
      mockContractRepo._setTxFindByIdResult(contract)

      const updatedMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        netWeight: '15.00',
        amountToPay: '300.00', // 15 * 20 = 300
      })
      mockMeasurementRepo._setTxUpdateResult(updatedMeasurement)

      // Act
      const result = await useCase.execute({
        measurementId: 42,
        userId: 'user-123',
        data: { netWeight: '15.00' },
      })

      // Assert
      expect(result.amountToPay).toBe('300.00')
      expect(mockContractRepo.txFindById).toHaveBeenCalledTimes(1)
      expect(mockMeasurementRepo.txUpdate).toHaveBeenCalledTimes(1)
    })

    it('should recalculate amounts when contract changes', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        netWeight: '10.00',
      })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)

      const newContract = createContract({
        id: 2,
        unitType: 'TONELADA',
        pricePerTon: '30.00', // Different price
        issRate: '5.00',
        irRate: '1.50',
      })
      mockContractRepo._setTxFindByIdResult(newContract)

      const updatedMeasurement = createMeasurement({
        id: 42,
        contractId: 2,
        amountToPay: '300.00', // 10 * 30 = 300
      })
      mockMeasurementRepo._setTxUpdateResult(updatedMeasurement)

      // Act
      const result = await useCase.execute({
        measurementId: 42,
        userId: 'user-123',
        data: { contractId: 2 },
      })

      // Assert
      expect(result.contractId).toBe(2)
      expect(mockContractRepo.txFindById).toHaveBeenCalledTimes(1)
    })

    it('should recalculate both old and new contract when contract changes', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        netWeight: '10.00',
      })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)

      const newContract = createContract({
        id: 2,
        unitType: 'TONELADA',
        pricePerTon: '30.00',
      })
      mockContractRepo._setTxFindByIdResult(newContract)

      const updatedMeasurement = createMeasurement({
        id: 42,
        contractId: 2,
      })
      mockMeasurementRepo._setTxUpdateResult(updatedMeasurement)

      // Act
      await useCase.execute({
        measurementId: 42,
        userId: 'user-123',
        data: { contractId: 2 },
      })

      // Assert - Both contracts should be recalculated
      const recalculateCalls = mockQuantityService._getTxRecalculateCalls()
      expect(recalculateCalls).toContain(1) // Old contract
      expect(recalculateCalls).toContain(2) // New contract
    })

    it('should update status without recalculation', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        status: 'Em Aberto',
      })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)

      const updatedMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        status: 'Aprovado',
      })
      mockMeasurementRepo._setTxUpdateResult(updatedMeasurement)

      // Act
      const result = await useCase.execute({
        measurementId: 42,
        userId: 'user-123',
        data: { status: 'Aprovado' },
      })

      // Assert
      expect(result.status).toBe('Aprovado')
      expect(mockContractRepo.txFindById).not.toHaveBeenCalled()
    })

    it('should publish MeasurementUpdated event', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        amountToPay: '200.00',
      })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)

      const updatedMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        observations: 'Updated',
        amountToPay: '200.00',
      })
      mockMeasurementRepo._setTxUpdateResult(updatedMeasurement)

      // Act
      await useCase.execute({
        measurementId: 42,
        userId: 'user-123',
        data: { observations: 'Updated' },
      })

      // Assert
      const publishedEvents = mockEventBus._getPublishedEvents()
      expect(publishedEvents.length).toBe(1)
      expect(publishedEvents[0].eventName).toBe('measurement.updated')
      expect(publishedEvents[0].aggregateId).toBe('42')
      expect(publishedEvents[0].payload).toMatchObject({
        measurementId: 42,
        userId: 'user-123',
        oldAmountToPay: '200.00',
        newAmountToPay: '200.00',
      })
    })

    it('should update FIXO measurement with km values', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        kmInicial: '1000.00',
        kmFinal: '1100.00',
        amountToPay: '250.00',
      })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)

      const contract = createContract({
        id: 1,
        unitType: 'FIXO',
        valorKmRodado: '2.50',
      })
      mockContractRepo._setTxFindByIdResult(contract)

      const updatedMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        kmInicial: '1000.00',
        kmFinal: '1200.00',
        amountToPay: '500.00', // 200 km * 2.50 = 500
      })
      mockMeasurementRepo._setTxUpdateResult(updatedMeasurement)

      // Act
      const result = await useCase.execute({
        measurementId: 42,
        userId: 'user-123',
        data: { kmFinal: '1200.00' },
      })

      // Assert
      expect(result.amountToPay).toBe('500.00')
    })
  })

  describe('execute - error scenarios', () => {
    it('should throw MeasurementNotFoundError when measurement does not exist', async () => {
      // Arrange
      mockMeasurementRepo._setTxFindByIdResult(null)

      // Act & Assert
      await expect(
        useCase.execute({
          measurementId: 999,
          userId: 'user-123',
          data: { observations: 'Test' },
        })
      ).rejects.toThrow(MeasurementNotFoundError)

      expect(mockMeasurementRepo.txUpdate).not.toHaveBeenCalled()
      expect(mockEventBus.publish).not.toHaveBeenCalled()
    })

    it('should throw ContractNotFoundError when new contract does not exist', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({ id: 42, contractId: 1 })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)
      mockContractRepo._setTxFindByIdResult(null) // Contract not found

      // Act & Assert
      await expect(
        useCase.execute({
          measurementId: 42,
          userId: 'user-123',
          data: { contractId: 999 },
        })
      ).rejects.toThrow(ContractNotFoundError)
    })

    it('should throw NegativeDistanceError when kmFinal < kmInicial', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({
        id: 42,
        contractId: 1,
        kmInicial: '1000.00',
        kmFinal: '1100.00',
      })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)

      const contract = createContract({
        id: 1,
        unitType: 'FIXO',
        valorKmRodado: '2.50',
      })
      mockContractRepo._setTxFindByIdResult(contract)

      // Act & Assert
      await expect(
        useCase.execute({
          measurementId: 42,
          userId: 'user-123',
          data: { kmFinal: '900.00' }, // Less than existing kmInicial
        })
      ).rejects.toThrow(NegativeDistanceError)
    })
  })

  describe('transaction behavior', () => {
    it('should execute all operations within a single transaction', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({ id: 42, contractId: 1 })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)

      const updatedMeasurement = createMeasurement({ id: 42, contractId: 1 })
      mockMeasurementRepo._setTxUpdateResult(updatedMeasurement)

      // Act
      await useCase.execute({
        measurementId: 42,
        userId: 'user-123',
        data: { observations: 'Test' },
      })

      // Assert
      expect(mockUow._getTransactionCount()).toBe(1)
    })

    it('should not publish event if update fails', async () => {
      // Arrange
      const existingMeasurement = createMeasurement({ id: 42, contractId: 1 })
      mockMeasurementRepo._setTxFindByIdResult(existingMeasurement)
      mockMeasurementRepo._setTxUpdateResult(null) // Update fails

      // Act & Assert
      await expect(
        useCase.execute({
          measurementId: 42,
          userId: 'user-123',
          data: { observations: 'Test' },
        })
      ).rejects.toThrow(MeasurementNotFoundError)

      expect(mockEventBus.publish).not.toHaveBeenCalled()
    })
  })
})
