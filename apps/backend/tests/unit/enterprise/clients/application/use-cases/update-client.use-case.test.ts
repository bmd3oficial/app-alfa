import { beforeEach, describe, expect, it } from 'bun:test'
import { UpdateClientUseCase } from '@/enterprise/clients/application/use-cases/update-client.use-case'
import {
  ClientNotFoundError,
  InvalidTaxIdError,
  TaxIdAlreadyExistsError,
} from '@/enterprise/clients/domain/errors/client.errors'
import { createClient, resetClientFactory } from '../../../../factories/client.factory'
import { createMockClientRepository } from '../../../../mocks/client.repository.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('UpdateClientUseCase', () => {
  const mockRepo = createMockClientRepository()
  const mockUow = createMockUnitOfWork()
  const mockEventBus = createMockEventBus()
  let useCase: UpdateClientUseCase

  beforeEach(() => {
    mockRepo._reset()
    mockUow._reset()
    mockEventBus._reset()
    resetClientFactory()
    useCase = new UpdateClientUseCase(mockRepo, mockUow, mockEventBus)
  })

  it('updates a client successfully', async () => {
    const existingClient = createClient()
    const updatedClient = createClient({ companyName: 'Updated Company' })
    mockRepo._setTxFindByIdResult(existingClient)
    mockRepo._setTxUpdateResult(updatedClient)

    const result = await useCase.execute({
      clientId: existingClient.id,
      data: { companyName: 'Updated Company' },
    })

    expect(result).toEqual(updatedClient)
    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
  })

  it('throws ClientNotFoundError when client does not exist', async () => {
    mockRepo._setTxFindByIdResult(null)

    await expect(
      useCase.execute({ clientId: 999, data: { companyName: 'Test' } })
    ).rejects.toBeInstanceOf(ClientNotFoundError)
  })

  it('validates and normalizes new tax ID', async () => {
    const existingClient = createClient({ taxId: '11222333000181' })
    const updatedClient = createClient({ taxId: '11444777000161' })
    mockRepo._setTxFindByIdResult(existingClient)
    mockRepo._setTxFindByTaxIdResult(null)
    mockRepo._setTxUpdateResult(updatedClient)

    await useCase.execute({
      clientId: existingClient.id,
      data: { taxId: '11.444.777/0001-61' },
    })

    expect(mockRepo.txFindByTaxId).toHaveBeenCalledWith(expect.anything(), '11444777000161')
  })

  it('throws InvalidTaxIdError for invalid tax ID', async () => {
    const existingClient = createClient()
    mockRepo._setTxFindByIdResult(existingClient)

    await expect(
      useCase.execute({
        clientId: existingClient.id,
        data: { taxId: '12345' },
      })
    ).rejects.toBeInstanceOf(InvalidTaxIdError)
  })

  it('throws TaxIdAlreadyExistsError when tax ID belongs to another client', async () => {
    const existingClient = createClient({ taxId: '11222333000181' })
    const anotherClient = createClient({ id: 99, taxId: '11444777000161' })
    mockRepo._setTxFindByIdResult(existingClient)
    mockRepo._setTxFindByTaxIdResult(anotherClient)

    await expect(
      useCase.execute({
        clientId: existingClient.id,
        data: { taxId: '11.444.777/0001-61' },
      })
    ).rejects.toBeInstanceOf(TaxIdAlreadyExistsError)
  })

  it('skips duplicate check when tax ID is unchanged', async () => {
    const existingClient = createClient({ taxId: '11222333000181' })
    const updatedClient = createClient({ taxId: '11222333000181', companyName: 'Updated' })
    mockRepo._setTxFindByIdResult(existingClient)
    mockRepo._setTxUpdateResult(updatedClient)

    await useCase.execute({
      clientId: existingClient.id,
      data: { taxId: '11.222.333/0001-81' },
    })

    expect(mockRepo.txFindByTaxId).not.toHaveBeenCalled()
  })

  it('allows clearing tax ID to null', async () => {
    const existingClient = createClient({ taxId: '11222333000181' })
    const updatedClient = createClient({ taxId: null })
    mockRepo._setTxFindByIdResult(existingClient)
    mockRepo._setTxUpdateResult(updatedClient)

    const result = await useCase.execute({
      clientId: existingClient.id,
      data: { taxId: null },
    })

    expect(result.taxId).toBeNull()
  })

  it('supports deprecated Portuguese field names', async () => {
    const existingClient = createClient({ taxId: null })
    const updatedClient = createClient({ companyName: 'Empresa Teste' })
    mockRepo._setTxFindByIdResult(existingClient)
    mockRepo._setTxUpdateResult(updatedClient)

    const result = await useCase.execute({
      clientId: existingClient.id,
      data: { razaoSocial: 'Empresa Teste' },
    })

    expect(result).toEqual(updatedClient)
  })

  it('throws ClientNotFoundError when txUpdate returns null', async () => {
    const existingClient = createClient()
    mockRepo._setTxFindByIdResult(existingClient)
    mockRepo._setTxUpdateResult(null)

    await expect(
      useCase.execute({
        clientId: existingClient.id,
        data: { companyName: 'Test' },
      })
    ).rejects.toBeInstanceOf(ClientNotFoundError)
  })

  it('uses transaction for atomicity', async () => {
    const existingClient = createClient({ taxId: null })
    const updatedClient = createClient()
    mockRepo._setTxFindByIdResult(existingClient)
    mockRepo._setTxUpdateResult(updatedClient)

    await useCase.execute({
      clientId: existingClient.id,
      data: { companyName: 'Test' },
    })

    expect(mockUow._getTransactionCount()).toBe(1)
  })
})
