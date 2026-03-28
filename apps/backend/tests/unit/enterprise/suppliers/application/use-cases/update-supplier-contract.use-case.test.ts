import { describe, expect, it } from 'bun:test'
import { UpdateSupplierContractUseCase } from '@/enterprise/suppliers/application/use-cases/update-supplier-contract.use-case'
import { SupplierContractNotFoundError } from '@/enterprise/suppliers/domain/errors/supplier.errors'
import type {
  SupplierContract,
  UpdateSupplierContractInput,
} from '@/enterprise/suppliers/domain/supplier-contract.entity'
import type { SupplierContractRepository } from '@/enterprise/suppliers/domain/supplier-contract.repository'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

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

describe('UpdateSupplierContractUseCase', () => {
  function createDeps(opts: {
    existing?: SupplierContract | null
    updated?: SupplierContract | null
  }) {
    const uow = createMockUnitOfWork()

    const repository = {
      txFindById: async (_ctx: unknown, _id: number) => opts.existing ?? null,
      txUpdate: async (_ctx: unknown, _id: number, _input: UpdateSupplierContractInput) =>
        opts.updated ?? null,
    } as unknown as SupplierContractRepository

    const useCase = new UpdateSupplierContractUseCase(repository, uow)
    return { useCase, uow, repository }
  }

  it('updates a contract when it exists', async () => {
    const existingContract = makeContract()
    const updatedContract = makeContract({ title: 'Titulo atualizado', status: 'Suspenso' })

    const { useCase } = createDeps({
      existing: existingContract,
      updated: updatedContract,
    })

    const result = await useCase.execute({
      contractId: 1,
      data: { title: 'Titulo atualizado', status: 'Suspenso' },
    })

    expect(result.title).toBe('Titulo atualizado')
    expect(result.status).toBe('Suspenso')
  })

  it('throws SupplierContractNotFoundError when contract does not exist (on find)', async () => {
    const { useCase } = createDeps({ existing: null })

    await expect(
      useCase.execute({ contractId: 999, data: { title: 'New title' } })
    ).rejects.toBeInstanceOf(SupplierContractNotFoundError)
  })

  it('throws SupplierContractNotFoundError when update returns null', async () => {
    const { useCase } = createDeps({
      existing: makeContract(),
      updated: null,
    })

    await expect(
      useCase.execute({ contractId: 1, data: { title: 'New title' } })
    ).rejects.toBeInstanceOf(SupplierContractNotFoundError)
  })

  it('executes within a transaction', async () => {
    const { useCase, uow } = createDeps({
      existing: makeContract(),
      updated: makeContract(),
    })

    await useCase.execute({ contractId: 1, data: { title: 'Updated' } })

    expect(uow._getTransactionCount()).toBe(1)
  })

  it('converts string dates to Date objects', async () => {
    let capturedInput: UpdateSupplierContractInput | null = null
    const uow = createMockUnitOfWork()

    const repository = {
      txFindById: async () => makeContract(),
      txUpdate: async (_ctx: unknown, _id: number, input: UpdateSupplierContractInput) => {
        capturedInput = input
        return makeContract()
      },
    } as unknown as SupplierContractRepository

    const useCase = new UpdateSupplierContractUseCase(repository, uow)

    await useCase.execute({
      contractId: 1,
      data: {
        startDate: '2026-06-01',
        endDate: '2026-12-31',
      },
    })

    expect(capturedInput!.startDate).toBeInstanceOf(Date)
    expect(capturedInput!.endDate).toBeInstanceOf(Date)
  })
})
