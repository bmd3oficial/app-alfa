import { beforeEach, describe, expect, it } from 'bun:test'
import { CreateClientUseCase } from '@/enterprise/clients/application/use-cases/create-client.use-case'
import {
  InvalidTaxIdError,
  TaxIdAlreadyExistsError,
} from '@/enterprise/clients/domain/errors/client.errors'
import { createClient, resetClientFactory } from '../../../../factories/client.factory'
import { createMockClientRepository } from '../../../../mocks/client.repository.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('CreateClientUseCase', () => {
  const mockRepo = createMockClientRepository()
  const mockUow = createMockUnitOfWork()
  const mockEventBus = createMockEventBus()
  let useCase: CreateClientUseCase

  beforeEach(() => {
    mockRepo._reset()
    mockUow._reset()
    mockEventBus._reset()
    resetClientFactory()
    useCase = new CreateClientUseCase(mockRepo, mockUow, mockEventBus)
  })

  it('creates a client without tax ID', async () => {
    const expectedClient = createClient({ taxId: null })
    mockRepo._setTxCreateResult(expectedClient)

    const result = await useCase.execute({ companyName: 'Test Company' })

    expect(result).toEqual(expectedClient)
    expect(mockUow.transaction).toHaveBeenCalledTimes(1)
    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
  })

  it('creates a client with valid CNPJ tax ID', async () => {
    const expectedClient = createClient({ taxId: '11222333000181' })
    mockRepo._setTxCreateResult(expectedClient)
    mockRepo._setTxFindByTaxIdResult(null)

    const result = await useCase.execute({
      companyName: 'Test Company',
      taxId: '11.222.333/0001-81',
    })

    expect(result).toEqual(expectedClient)
    expect(mockRepo.txFindByTaxId).toHaveBeenCalledTimes(1)
  })

  it('normalizes tax ID before checking for duplicates', async () => {
    const expectedClient = createClient()
    mockRepo._setTxCreateResult(expectedClient)
    mockRepo._setTxFindByTaxIdResult(null)

    await useCase.execute({ taxId: '11.222.333/0001-81' })

    expect(mockRepo.txFindByTaxId).toHaveBeenCalledWith(expect.anything(), '11222333000181')
  })

  it('throws InvalidTaxIdError for invalid tax ID', async () => {
    await expect(useCase.execute({ taxId: '12345' })).rejects.toBeInstanceOf(InvalidTaxIdError)
  })

  it('throws TaxIdAlreadyExistsError when tax ID already exists', async () => {
    const existingClient = createClient()
    mockRepo._setTxFindByTaxIdResult(existingClient)

    await expect(useCase.execute({ taxId: '11.222.333/0001-81' })).rejects.toBeInstanceOf(
      TaxIdAlreadyExistsError
    )
  })

  it('supports deprecated Portuguese field names', async () => {
    const expectedClient = createClient({ taxId: null })
    mockRepo._setTxCreateResult(expectedClient)

    const result = await useCase.execute({
      razaoSocial: 'Empresa Teste',
      endereco: 'Rua A',
      bairro: 'Centro',
      cidade: 'SP',
      estado: 'SP',
      cep: '01001-000',
      telefone: '(11) 99999-0000',
      observacoes: 'Notas',
    })

    expect(result).toEqual(expectedClient)
  })

  it('uses cnpj field as fallback for taxId', async () => {
    const expectedClient = createClient()
    mockRepo._setTxCreateResult(expectedClient)
    mockRepo._setTxFindByTaxIdResult(null)

    await useCase.execute({ cnpj: '11.222.333/0001-81' })

    expect(mockRepo.txFindByTaxId).toHaveBeenCalledWith(expect.anything(), '11222333000181')
  })

  it('uses transaction for atomicity', async () => {
    const expectedClient = createClient({ taxId: null })
    mockRepo._setTxCreateResult(expectedClient)

    await useCase.execute({ companyName: 'Test' })

    expect(mockUow._getTransactionCount()).toBe(1)
  })
})
