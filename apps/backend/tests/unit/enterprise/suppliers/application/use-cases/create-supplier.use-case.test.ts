import { beforeEach, describe, expect, it } from 'bun:test'
import { CreateSupplierUseCase } from '@/enterprise/suppliers/application/use-cases/create-supplier.use-case'
import {
  DocumentAlreadyExistsError,
  InvalidDocumentError,
} from '@/enterprise/suppliers/domain/errors/supplier.errors'
import { createSupplier, resetSupplierFactory } from '../../../../factories/supplier.factory'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockSupplierRepository } from '../../../../mocks/supplier.repository.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('CreateSupplierUseCase', () => {
  const mockRepo = createMockSupplierRepository()
  const mockUow = createMockUnitOfWork()
  const mockEventBus = createMockEventBus()
  let useCase: CreateSupplierUseCase

  beforeEach(() => {
    mockRepo._reset()
    mockUow._reset()
    mockEventBus._reset()
    resetSupplierFactory()
    useCase = new CreateSupplierUseCase(mockRepo, mockUow, mockEventBus)
  })

  it('creates a supplier without document', async () => {
    const expectedSupplier = createSupplier({ document: null })
    mockRepo._setTxCreateResult(expectedSupplier)

    const result = await useCase.execute({ companyName: 'Test Supplier' })

    expect(result).toEqual(expectedSupplier)
    expect(mockUow.transaction).toHaveBeenCalledTimes(1)
    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
  })

  it('creates a supplier with valid CNPJ document', async () => {
    const expectedSupplier = createSupplier({ document: '11222333000181' })
    mockRepo._setTxCreateResult(expectedSupplier)
    mockRepo._setTxFindByDocumentResult(null)

    const result = await useCase.execute({
      companyName: 'Test Supplier',
      document: '11.222.333/0001-81',
    })

    expect(result).toEqual(expectedSupplier)
    expect(mockRepo.txFindByDocument).toHaveBeenCalledTimes(1)
  })

  it('normalizes document before checking for duplicates', async () => {
    const expectedSupplier = createSupplier()
    mockRepo._setTxCreateResult(expectedSupplier)
    mockRepo._setTxFindByDocumentResult(null)

    await useCase.execute({ document: '11.222.333/0001-81' })

    expect(mockRepo.txFindByDocument).toHaveBeenCalledWith(expect.anything(), '11222333000181')
  })

  it('throws InvalidDocumentError for invalid document', async () => {
    await expect(useCase.execute({ document: '12345' })).rejects.toBeInstanceOf(
      InvalidDocumentError
    )
  })

  it('throws DocumentAlreadyExistsError when document already exists', async () => {
    const existingSupplier = createSupplier()
    mockRepo._setTxFindByDocumentResult(existingSupplier)

    await expect(useCase.execute({ document: '11.222.333/0001-81' })).rejects.toBeInstanceOf(
      DocumentAlreadyExistsError
    )
  })

  it('supports deprecated Portuguese field names', async () => {
    const expectedSupplier = createSupplier({ document: null })
    mockRepo._setTxCreateResult(expectedSupplier)

    const result = await useCase.execute({
      razaoSocial: 'Empresa Teste',
      nomeFantasia: 'Fantasia',
      tipoPessoa: 'Juridica',
      endereco: 'Rua A',
      bairro: 'Centro',
      cidade: 'SP',
      estado: 'SP',
      cep: '01001-000',
      telefone: '(11) 99999-0000',
      celular: '(11) 88888-0000',
      contatoResponsavel: 'Joao',
      banco: 'BB',
      agencia: '1234',
      conta: '56789',
      tipoConta: 'Corrente',
      pix: 'pix@test.com',
      categoria: 'Transporte',
      observacoes: 'Notas',
    })

    expect(result).toEqual(expectedSupplier)
  })

  it('uses documento field as fallback for document', async () => {
    const expectedSupplier = createSupplier()
    mockRepo._setTxCreateResult(expectedSupplier)
    mockRepo._setTxFindByDocumentResult(null)

    await useCase.execute({ documento: '11.222.333/0001-81' })

    expect(mockRepo.txFindByDocument).toHaveBeenCalledWith(expect.anything(), '11222333000181')
  })

  it('uses transaction for atomicity', async () => {
    const expectedSupplier = createSupplier({ document: null })
    mockRepo._setTxCreateResult(expectedSupplier)

    await useCase.execute({ companyName: 'Test' })

    expect(mockUow._getTransactionCount()).toBe(1)
  })
})
