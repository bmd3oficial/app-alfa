import { beforeEach, describe, expect, it } from 'bun:test'
import { ListClientContractsUseCase } from '@/enterprise/clients/application/use-cases/list-client-contracts.use-case'
import { ClientNotFoundError } from '@/enterprise/clients/domain/errors/client.errors'
import {
  createClient,
  createClientContract,
  resetClientFactory,
} from '../../../../factories/client.factory'
import { createMockClientRepository } from '../../../../mocks/client.repository.mock'

describe('ListClientContractsUseCase', () => {
  const mockRepo = createMockClientRepository()
  let useCase: ListClientContractsUseCase

  beforeEach(() => {
    mockRepo._reset()
    resetClientFactory()
    useCase = new ListClientContractsUseCase(mockRepo)
  })

  it('returns contracts for an existing client', async () => {
    const client = createClient()
    const contracts = [createClientContract(), createClientContract()]
    mockRepo._setFindByIdResult(client)
    mockRepo._setGetContractsResult(contracts)

    const result = await useCase.execute({ clientId: client.id })

    expect(result).toEqual(contracts)
    expect(mockRepo.findById).toHaveBeenCalledWith(client.id)
    expect(mockRepo.getContracts).toHaveBeenCalledWith(client.id)
  })

  it('throws ClientNotFoundError when client does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ clientId: 999 })).rejects.toBeInstanceOf(ClientNotFoundError)
  })

  it('returns empty array when client has no contracts', async () => {
    const client = createClient()
    mockRepo._setFindByIdResult(client)
    mockRepo._setGetContractsResult([])

    const result = await useCase.execute({ clientId: client.id })

    expect(result).toEqual([])
  })
})
