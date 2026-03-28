import { beforeEach, describe, expect, it } from 'bun:test'
import { GetMeasurementUseCase } from '@/enterprise/measurements/application/use-cases/get-measurement.use-case'
import { MeasurementNotFoundError } from '@/enterprise/measurements/domain/errors/measurement.errors'
import type { Measurement } from '@/enterprise/measurements/domain/measurement.entity'
import {
  createMeasurement,
  createMeasurementAttachment,
  createMeasurementContract,
  createMeasurementWithRelations,
  resetMeasurementFactory,
} from '../../../../factories/measurement.factory'
import { createMockMeasurementRepository } from '../../../../mocks/measurement.repository.mock'

describe('GetMeasurementUseCase', () => {
  let useCase: GetMeasurementUseCase
  let mockRepo: ReturnType<typeof createMockMeasurementRepository>

  beforeEach(() => {
    resetMeasurementFactory()
    mockRepo = createMockMeasurementRepository()
    useCase = new GetMeasurementUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return measurement when it exists (without relations)', async () => {
      // Arrange
      const expectedMeasurement = createMeasurement({ id: 42 })
      mockRepo._setFindByIdResult(expectedMeasurement)

      // Act
      const result = await useCase.execute({ measurementId: 42 })

      // Assert
      expect(result).toEqual(expectedMeasurement)
      expect(mockRepo.findById).toHaveBeenCalledTimes(1)
      expect(mockRepo.findById).toHaveBeenCalledWith(42)
      expect(mockRepo.findByIdWithRelations).not.toHaveBeenCalled()
    })

    it('should return measurement with relations when includeRelations is true', async () => {
      // Arrange
      const measurementWithRelations = createMeasurementWithRelations({
        id: 42,
        contract: createMeasurementContract({ id: 5, title: 'Test Contract' }),
        attachments: [createMeasurementAttachment(42, { id: 100 })],
      })
      mockRepo._setFindByIdWithRelationsResult(measurementWithRelations)

      // Act
      const result = await useCase.execute({ measurementId: 42, includeRelations: true })

      // Assert
      expect(result).toEqual(measurementWithRelations)
      expect(mockRepo.findByIdWithRelations).toHaveBeenCalledTimes(1)
      expect(mockRepo.findByIdWithRelations).toHaveBeenCalledWith(42)
      expect(mockRepo.findById).not.toHaveBeenCalled()
    })

    it('should throw MeasurementNotFoundError when measurement does not exist', async () => {
      // Arrange
      mockRepo._setFindByIdResult(null)

      // Act & Assert
      await expect(useCase.execute({ measurementId: 999 })).rejects.toThrow(
        MeasurementNotFoundError
      )
      expect(mockRepo.findById).toHaveBeenCalledTimes(1)
      expect(mockRepo.findById).toHaveBeenCalledWith(999)
    })

    it('should throw MeasurementNotFoundError when measurement with relations does not exist', async () => {
      // Arrange
      mockRepo._setFindByIdWithRelationsResult(null)

      // Act & Assert
      await expect(useCase.execute({ measurementId: 999, includeRelations: true })).rejects.toThrow(
        MeasurementNotFoundError
      )
      expect(mockRepo.findByIdWithRelations).toHaveBeenCalledTimes(1)
    })

    it('should include measurementId in error message', async () => {
      // Arrange
      mockRepo._setFindByIdResult(null)
      const measurementId = 12345

      // Act & Assert
      try {
        await useCase.execute({ measurementId })
        // Should not reach here
        expect(true).toBe(false)
      } catch (error) {
        expect(error).toBeInstanceOf(MeasurementNotFoundError)
        expect((error as MeasurementNotFoundError).message).toContain(String(measurementId))
      }
    })

    it('should return measurement with all fields populated', async () => {
      // Arrange
      const now = new Date()
      const expectedMeasurement = createMeasurement({
        id: 1,
        contractId: 10,
        userId: 'user-123',
        driverId: 5,
        client: 'Acme Corp',
        driver: 'John Driver',
        plate: 'XYZ-9999',
        contractDate: '2024-06-15',
        time: '10:30',
        ticket: 'TKT-ABC',
        netWeight: '15.75',
        finalDisposition: '15.00',
        tipoMedicao: 'Basculante',
        amountToPay: '315.00',
        aliquot: '5.00',
        iss: '15.75',
        ir: '4.73',
        pricePerTon: '20.00',
        issRate: '5.00',
        irRate: '1.50',
        observations: 'Test observation',
        status: 'Aprovado',
        createdAt: now,
        updatedAt: now,
      })
      mockRepo._setFindByIdResult(expectedMeasurement)

      // Act
      const result = await useCase.execute({ measurementId: 1 })

      // Assert
      expect(result.id).toBe(1)
      expect(result.contractId).toBe(10)
      expect(result.client).toBe('Acme Corp')
      expect(result.driver).toBe('John Driver')
      expect(result.plate).toBe('XYZ-9999')
      expect(result.netWeight).toBe('15.75')
      expect(result.amountToPay).toBe('315.00')
      expect(result.status).toBe('Aprovado')
      expect(result.observations).toBe('Test observation')
    })

    it('should handle measurement without contract (contractId is null)', async () => {
      // Arrange
      const measurementWithRelations = createMeasurementWithRelations({
        id: 42,
        contractId: null,
        contract: null,
        attachments: [],
      })
      mockRepo._setFindByIdWithRelationsResult(measurementWithRelations)

      // Act
      const result = await useCase.execute({ measurementId: 42, includeRelations: true })

      // Assert
      expect(result).toEqual(measurementWithRelations)
      expect('contract' in result && result.contract).toBeNull()
    })

    it('should default includeRelations to false when not provided', async () => {
      // Arrange
      const expectedMeasurement = createMeasurement({ id: 42 })
      mockRepo._setFindByIdResult(expectedMeasurement)

      // Act
      await useCase.execute({ measurementId: 42 })

      // Assert
      expect(mockRepo.findById).toHaveBeenCalledTimes(1)
      expect(mockRepo.findByIdWithRelations).not.toHaveBeenCalled()
    })

    it('should handle measurement with many attachments (3+)', async () => {
      // Arrange
      const measurementId = 42
      const measurementWithRelations = createMeasurementWithRelations({
        id: measurementId,
        contract: createMeasurementContract({ id: 5, title: 'Multi-Attachment Contract' }),
        attachments: [
          createMeasurementAttachment(measurementId, { id: 100, filename: 'file1.pdf' }),
          createMeasurementAttachment(measurementId, { id: 101, filename: 'file2.jpg' }),
          createMeasurementAttachment(measurementId, { id: 102, filename: 'file3.doc' }),
          createMeasurementAttachment(measurementId, { id: 103, filename: 'file4.png' }),
        ],
      })
      mockRepo._setFindByIdWithRelationsResult(measurementWithRelations)

      // Act
      const result = await useCase.execute({ measurementId, includeRelations: true })

      // Assert
      expect(result).toEqual(measurementWithRelations)
      expect('attachments' in result && result.attachments.length).toBe(4)
      expect(mockRepo.findByIdWithRelations).toHaveBeenCalledTimes(1)
    })

    it('should handle measurement with all nullable fields as null', async () => {
      // Arrange - create a measurement with all nullable fields explicitly set to null
      const now = new Date()
      const measurementWithNulls: Measurement = {
        id: 42,
        contractId: null,
        userId: 'user-1',
        driverId: null,
        client: 'Test Client',
        driver: 'Test Driver',
        plate: 'ABC-1234',
        contractDate: '2024-01-15',
        time: null,
        ticket: null,
        netWeight: null,
        finalDisposition: null,
        tipoMedicao: null,
        kmInicial: null,
        kmFinal: null,
        custoViagem: null,
        amountToPay: '210.00',
        aliquot: '5.00',
        iss: '10.50',
        ir: '3.15',
        pricePerTon: null,
        issRate: null,
        irRate: null,
        observations: null,
        status: 'Em Aberto',
        createdAt: now,
        updatedAt: now,
      }
      mockRepo._setFindByIdResult(measurementWithNulls)

      // Act
      const result = await useCase.execute({ measurementId: 42 })

      // Assert
      expect(result).toEqual(measurementWithNulls)
      expect(result.contractId).toBeNull()
      expect(result.driverId).toBeNull()
      expect(result.time).toBeNull()
      expect(result.ticket).toBeNull()
      expect(result.observations).toBeNull()
    })

    it('should handle measurement with empty attachments array', async () => {
      // Arrange
      const measurementWithRelations = createMeasurementWithRelations({
        id: 42,
        contract: createMeasurementContract({ id: 5 }),
        attachments: [],
      })
      mockRepo._setFindByIdWithRelationsResult(measurementWithRelations)

      // Act
      const result = await useCase.execute({ measurementId: 42, includeRelations: true })

      // Assert
      expect(result).toEqual(measurementWithRelations)
      expect('attachments' in result && result.attachments).toEqual([])
    })

    it('should handle large measurement IDs', async () => {
      // Arrange
      const largeMeasurementId = 999999999
      const measurement = createMeasurement({ id: largeMeasurementId })
      mockRepo._setFindByIdResult(measurement)

      // Act
      const result = await useCase.execute({ measurementId: largeMeasurementId })

      // Assert
      expect(result.id).toBe(largeMeasurementId)
      expect(mockRepo.findById).toHaveBeenCalledWith(largeMeasurementId)
    })
  })
})
