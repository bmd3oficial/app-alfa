import { describe, expect, it } from 'bun:test'
import { ListSupplierContractsUseCase } from '@/enterprise/suppliers/application/use-cases/list-supplier-contracts.use-case'
import type {
  ListSupplierContractsResult,
  SupplierContract,
} from '@/enterprise/suppliers/domain/supplier-contract.entity'
import type { SupplierContractRepository } from '@/enterprise/suppliers/domain/supplier-contract.repository'

const makeContract = (overrides?: Partial<SupplierContract>): SupplierContract => ({
  id: 1,
  supplierId: 10,
  contractNumber: 'FORN-2026-001',
  title: 'Servico de transporte',
  description: 'Contrato de transporte mensal',
  contractType: 'Servico',
  contractValue: '50000.00',
  monthlyValue: '5000.00',
  unitType: 'km',
  totalQuantity: '1000.00',
  consumedQuantity: '250.00',
  startDate: new Date('2026-01-01'),
  endDate: new Date('2026-12-31'),
  status: 'Ativo',
  progressPercentage: 25,
  paymentTerms: '30 dias',
  deliveryTerms: 'Entrega semanal',
  observations: null,
  notificationCount: 0,
  createdAt: new Date('2026-01-01T10:00:00Z'),
  updatedAt: new Date('2026-01-01T10:00:00Z'),
  ...overrides,
})

describe('ListSupplierContractsUseCase', () => {
  it('returns contracts with total count', async () => {
    const contracts = [makeContract({ id: 1 }), makeContract({ id: 2, title: 'Outro contrato' })]
    const expected: ListSupplierContractsResult = { contracts, total: 2 }

    const repository = {
      findAll: async () => expected,
    } as unknown as SupplierContractRepository

    const useCase = new ListSupplierContractsUseCase(repository)
    const result = await useCase.execute({})

    expect(result.contracts).toHaveLength(2)
    expect(result.total).toBe(2)
  })

  it('passes supplierId filter to repository', async () => {
    let capturedOptions: Record<string, unknown> = {}
    const repository = {
      findAll: async (options: Record<string, unknown>) => {
        capturedOptions = options
        return { contracts: [], total: 0 }
      },
    } as unknown as SupplierContractRepository

    const useCase = new ListSupplierContractsUseCase(repository)
    await useCase.execute({ supplierId: 5 })

    expect(capturedOptions.supplierId).toBe(5)
  })

  it('passes status filter to repository', async () => {
    let capturedOptions: Record<string, unknown> = {}
    const repository = {
      findAll: async (options: Record<string, unknown>) => {
        capturedOptions = options
        return { contracts: [], total: 0 }
      },
    } as unknown as SupplierContractRepository

    const useCase = new ListSupplierContractsUseCase(repository)
    await useCase.execute({ status: 'Encerrado' })

    expect(capturedOptions.status).toBe('Encerrado')
  })

  it('uses default limit of 50 and offset of 0', async () => {
    let capturedOptions: Record<string, unknown> = {}
    const repository = {
      findAll: async (options: Record<string, unknown>) => {
        capturedOptions = options
        return { contracts: [], total: 0 }
      },
    } as unknown as SupplierContractRepository

    const useCase = new ListSupplierContractsUseCase(repository)
    await useCase.execute({})

    expect(capturedOptions.limit).toBe(50)
    expect(capturedOptions.offset).toBe(0)
  })

  it('returns empty result when no contracts exist', async () => {
    const repository = {
      findAll: async () => ({ contracts: [], total: 0 }),
    } as unknown as SupplierContractRepository

    const useCase = new ListSupplierContractsUseCase(repository)
    const result = await useCase.execute({})

    expect(result.contracts).toHaveLength(0)
    expect(result.total).toBe(0)
  })
})
