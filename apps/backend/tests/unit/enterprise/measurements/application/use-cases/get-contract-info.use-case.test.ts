import { beforeEach, describe, expect, it } from 'bun:test'
import { GetContractInfoUseCase } from '@/enterprise/measurements/application/use-cases/get-contract-info.use-case'
import { NotFoundError } from '@/shared/errors/domain-error'
import {
  createContractWithClient,
  resetContractFactory,
} from '../../../../factories/contract.factory'
import { createMockContractRepository } from '../../../../mocks/contract.repository.mock'

describe('GetContractInfoUseCase', () => {
  let useCase: GetContractInfoUseCase
  let mockContractRepo: ReturnType<typeof createMockContractRepository>

  beforeEach(() => {
    resetContractFactory()
    mockContractRepo = createMockContractRepository()
    useCase = new GetContractInfoUseCase(mockContractRepo)
  })

  describe('execute - success scenarios', () => {
    it('should return contract info with calculated remaining quantity', async () => {
      // Arrange
      const contract = createContractWithClient({
        id: 42,
        contractNumber: 'CTR-0042',
        title: 'Test Contract',
        totalQuantity: '1000.00',
        consumedQuantity: '300.00',
        pricePerTon: '20.00',
        issRate: '5.00',
        irRate: '1.50',
        aliquota: '0.10',
        valorViagem: '200.00',
        valorKmRodado: '2.50',
        status: 'Ativo',
      })
      mockContractRepo._setFindByIdWithClientResult(contract)

      // Act
      const result = await useCase.execute({ contractId: 42 })

      // Assert
      expect(result.id).toBe(42)
      expect(result.contractNumber).toBe('CTR-0042')
      expect(result.title).toBe('Test Contract')
      expect(result.clientName).toBe('Client 1')
      expect(result.totalQuantity).toBe('1000.00')
      expect(result.consumedQuantity).toBe('300.00')
      expect(result.remainingQuantity).toBe('700.00')
      expect(result.pricePerTon).toBe('20.00')
      expect(result.issRate).toBe('5.00')
      expect(result.irRate).toBe('1.50')
      expect(result.aliquota).toBe('0.10')
      expect(result.valorViagem).toBe('200.00')
      expect(result.valorKmRodado).toBe('2.50')
      expect(result.status).toBe('Ativo')
    })

    it('should return null remaining quantity when total is null', async () => {
      // Arrange
      const contract = createContractWithClient({
        id: 42,
        totalQuantity: null,
        consumedQuantity: '300.00',
      })
      mockContractRepo._setFindByIdWithClientResult(contract)

      // Act
      const result = await useCase.execute({ contractId: 42 })

      // Assert
      expect(result.totalQuantity).toBeNull()
      expect(result.remainingQuantity).toBeNull()
    })

    it('should return null remaining quantity when consumed is null', async () => {
      // Arrange
      const contract = createContractWithClient({
        id: 42,
        totalQuantity: '1000.00',
        consumedQuantity: null,
      })
      mockContractRepo._setFindByIdWithClientResult(contract)

      // Act
      const result = await useCase.execute({ contractId: 42 })

      // Assert
      expect(result.consumedQuantity).toBeNull()
      expect(result.remainingQuantity).toBeNull()
    })

    it('should handle contract with no client', async () => {
      // Arrange
      const contract = createContractWithClient({
        id: 42,
      })
      // Override client to be null
      const contractWithNoClient = { ...contract, client: null }
      mockContractRepo._setFindByIdWithClientResult(contractWithNoClient)

      // Act
      const result = await useCase.execute({ contractId: 42 })

      // Assert
      expect(result.clientName).toBe('Unknown')
    })
  })

  describe('execute - error scenarios', () => {
    it('should throw NotFoundError when contract does not exist', async () => {
      // Arrange
      mockContractRepo._setFindByIdWithClientResult(null)

      // Act & Assert
      await expect(useCase.execute({ contractId: 999 })).rejects.toThrow(NotFoundError)
    })
  })
})
