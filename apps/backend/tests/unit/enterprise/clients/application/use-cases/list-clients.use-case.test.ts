import { beforeEach, describe, expect, it } from 'bun:test'
import { ListClientsUseCase } from '@/enterprise/clients/application/use-cases/list-clients.use-case'
import { createClients, resetClientFactory } from '../../../../factories/client.factory'
import { createMockClientRepository } from '../../../../mocks/client.repository.mock'

describe('ListClientsUseCase', () => {
  const mockRepo = createMockClientRepository()
  let useCase: ListClientsUseCase

  beforeEach(() => {
    mockRepo._reset()
    resetClientFactory()
    useCase = new ListClientsUseCase(mockRepo)
  })

  it('returns clients with total count', async () => {
    const clients = createClients(3)
    mockRepo._setFindAllResult(clients)
    mockRepo._setCountResult(3)

    const result = await useCase.execute({})

    expect(result.clients).toEqual(clients)
    expect(result.total).toBe(3)
  })

  it('passes filter options to repository', async () => {
    mockRepo._setFindAllResult([])
    mockRepo._setCountResult(0)

    await useCase.execute({
      limit: 10,
      offset: 5,
      search: 'test',
      status: 'Ativo',
    })

    expect(mockRepo.findAll).toHaveBeenCalledWith({
      limit: 10,
      offset: 5,
      search: 'test',
      status: 'Ativo',
    })
    expect(mockRepo.count).toHaveBeenCalledWith({
      search: 'test',
      status: 'Ativo',
    })
  })

  it('returns empty list when no clients exist', async () => {
    mockRepo._setFindAllResult([])
    mockRepo._setCountResult(0)

    const result = await useCase.execute({})

    expect(result.clients).toEqual([])
    expect(result.total).toBe(0)
  })
})
