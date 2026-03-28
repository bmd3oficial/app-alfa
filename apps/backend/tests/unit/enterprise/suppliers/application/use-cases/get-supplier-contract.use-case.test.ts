import { describe, expect, it } from 'bun:test'
import { GetSupplierContractUseCase } from '@/enterprise/suppliers/application/use-cases/get-supplier-contract.use-case'
import { SupplierContractNotFoundError } from '@/enterprise/suppliers/domain/errors/supplier.errors'
import type { SupplierContract } from '@/enterprise/suppliers/domain/supplier-contract.entity'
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

describe('GetSupplierContractUseCase', () => {
  it('returns the contract when found', async () => {
    const expected = makeContract()
    const repository = {
      findById: async (id: number) => (id === 1 ? expected : null),
    } as unknown as SupplierContractRepository

    const useCase = new GetSupplierContractUseCase(repository)
    const result = await useCase.execute({ contractId: 1 })

    expect(result).toEqual(expected)
  })

  it('throws SupplierContractNotFoundError when contract does not exist', async () => {
    const repository = {
      findById: async () => null,
    } as unknown as SupplierContractRepository

    const useCase = new GetSupplierContractUseCase(repository)

    await expect(useCase.execute({ contractId: 999 })).rejects.toBeInstanceOf(
      SupplierContractNotFoundError
    )
  })
})
