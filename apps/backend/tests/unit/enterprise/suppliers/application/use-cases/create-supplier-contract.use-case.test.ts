import { describe, expect, it } from 'bun:test'
import { CreateSupplierContractUseCase } from '@/enterprise/suppliers/application/use-cases/create-supplier-contract.use-case'
import { SupplierNotFoundError } from '@/enterprise/suppliers/domain/errors/supplier.errors'
import type { Supplier } from '@/enterprise/suppliers/domain/supplier.entity'
import type { SupplierRepository } from '@/enterprise/suppliers/domain/supplier.repository'
import type {
  CreateSupplierContractInput,
  SupplierContract,
} from '@/enterprise/suppliers/domain/supplier-contract.entity'
import type { SupplierContractRepository } from '@/enterprise/suppliers/domain/supplier-contract.repository'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

const makeSupplier = (overrides?: Partial<Supplier>): Supplier => ({
  id: 10,
  personType: 'Juridica',
  companyName: 'Fornecedor Teste LTDA',
  tradeName: 'Fornecedor Teste',
  document: '12345678000100',
  stateRegistration: null,
  municipalRegistration: null,
  address: null,
  addressNumber: null,
  addressComplement: null,
  neighborhood: null,
  city: null,
  state: null,
  postalCode: null,
  email: 'test@supplier.com',
  phoneNumber: null,
  mobileNumber: null,
  responsibleContact: null,
  bankName: null,
  bankBranch: null,
  bankAccount: null,
  accountType: null,
  pixKey: null,
  category: 'Transporte',
  notes: null,
  status: 'Ativo',
  createdAt: new Date('2026-01-01T10:00:00Z'),
  updatedAt: new Date('2026-01-01T10:00:00Z'),
  ...overrides,
})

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
  consumedQuantity: '0',
  startDate: new Date('2026-01-01'),
  endDate: new Date('2026-12-31'),
  status: 'Ativo',
  progressPercentage: 0,
  paymentTerms: '30 dias',
  deliveryTerms: 'Entrega semanal',
  observations: null,
  notificationCount: 0,
  createdAt: new Date('2026-01-01T10:00:00Z'),
  updatedAt: new Date('2026-01-01T10:00:00Z'),
  ...overrides,
})

describe('CreateSupplierContractUseCase', () => {
  function createDeps(opts: { supplier?: Supplier | null; createdContract?: SupplierContract }) {
    const uow = createMockUnitOfWork()

    const supplierRepository = {
      txFindById: async (_ctx: unknown, _id: number) => opts.supplier ?? null,
    } as unknown as SupplierRepository

    const contractRepository = {
      txCreate: async (_ctx: unknown, _input: CreateSupplierContractInput) =>
        opts.createdContract ?? makeContract(),
    } as unknown as SupplierContractRepository

    const useCase = new CreateSupplierContractUseCase(supplierRepository, contractRepository, uow)

    return { useCase, uow, supplierRepository, contractRepository }
  }

  it('creates a contract when supplier exists', async () => {
    const expectedContract = makeContract()
    const { useCase } = createDeps({
      supplier: makeSupplier(),
      createdContract: expectedContract,
    })

    const result = await useCase.execute({
      supplierId: 10,
      title: 'Servico de transporte',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
    })

    expect(result).toEqual(expectedContract)
    expect(result.supplierId).toBe(10)
    expect(result.title).toBe('Servico de transporte')
  })

  it('throws SupplierNotFoundError when supplier does not exist', async () => {
    const { useCase } = createDeps({ supplier: null })

    await expect(
      useCase.execute({
        supplierId: 999,
        title: 'Some contract',
        startDate: '2026-01-01',
        endDate: '2026-12-31',
      })
    ).rejects.toBeInstanceOf(SupplierNotFoundError)
  })

  it('executes within a transaction', async () => {
    const { useCase, uow } = createDeps({
      supplier: makeSupplier(),
      createdContract: makeContract(),
    })

    await useCase.execute({
      supplierId: 10,
      title: 'Servico de transporte',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
    })

    expect(uow._getTransactionCount()).toBe(1)
  })

  it('passes all optional fields to repository', async () => {
    let capturedInput: CreateSupplierContractInput | null = null
    const uow = createMockUnitOfWork()

    const supplierRepository = {
      txFindById: async () => makeSupplier(),
    } as unknown as SupplierRepository

    const contractRepository = {
      txCreate: async (_ctx: unknown, input: CreateSupplierContractInput) => {
        capturedInput = input
        return makeContract()
      },
    } as unknown as SupplierContractRepository

    const useCase = new CreateSupplierContractUseCase(supplierRepository, contractRepository, uow)

    await useCase.execute({
      supplierId: 10,
      contractNumber: 'FORN-2026-002',
      title: 'Novo contrato',
      description: 'Descricao do contrato',
      contractType: 'Material',
      contractValue: '100000.00',
      monthlyValue: '10000.00',
      unitType: 'ton',
      totalQuantity: '500.00',
      startDate: '2026-03-01',
      endDate: '2026-12-31',
      status: 'Ativo',
      paymentTerms: '60 dias',
      deliveryTerms: 'Entrega mensal',
      observations: 'Observacao teste',
    })

    expect(capturedInput).not.toBeNull()
    expect(capturedInput!.contractNumber).toBe('FORN-2026-002')
    expect(capturedInput!.description).toBe('Descricao do contrato')
    expect(capturedInput!.contractType).toBe('Material')
    expect(capturedInput!.contractValue).toBe('100000.00')
    expect(capturedInput!.paymentTerms).toBe('60 dias')
    expect(capturedInput!.observations).toBe('Observacao teste')
  })

  it('converts string dates to Date objects', async () => {
    let capturedInput: CreateSupplierContractInput | null = null
    const uow = createMockUnitOfWork()

    const supplierRepository = {
      txFindById: async () => makeSupplier(),
    } as unknown as SupplierRepository

    const contractRepository = {
      txCreate: async (_ctx: unknown, input: CreateSupplierContractInput) => {
        capturedInput = input
        return makeContract()
      },
    } as unknown as SupplierContractRepository

    const useCase = new CreateSupplierContractUseCase(supplierRepository, contractRepository, uow)

    await useCase.execute({
      supplierId: 10,
      title: 'Test',
      startDate: '2026-06-01',
      endDate: '2026-12-31',
    })

    expect(capturedInput!.startDate).toBeInstanceOf(Date)
    expect(capturedInput!.endDate).toBeInstanceOf(Date)
  })
})
