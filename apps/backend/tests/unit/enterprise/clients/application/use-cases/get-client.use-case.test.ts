import { beforeEach, describe, expect, it } from 'bun:test'
import { GetClientUseCase } from '@/enterprise/clients/application/use-cases/get-client.use-case'
import { ClientNotFoundError } from '@/enterprise/clients/domain/errors/client.errors'
import { createClient, resetClientFactory } from '../../../../factories/client.factory'
import { createMockClientRepository } from '../../../../mocks/client.repository.mock'

describe('GetClientUseCase', () => {
  const mockRepo = createMockClientRepository()
  let useCase: GetClientUseCase

  beforeEach(() => {
    mockRepo._reset()
    resetClientFactory()
    useCase = new GetClientUseCase(mockRepo)
  })

  it('returns a client by ID', async () => {
    const client = createClient()
    mockRepo._setFindByIdResult(client)

    const result = await useCase.execute({ clientId: client.id })

    expect(result).toEqual(client)
    expect(mockRepo.findById).toHaveBeenCalledWith(client.id)
  })

  it('throws ClientNotFoundError when client does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ clientId: 999 })).rejects.toBeInstanceOf(ClientNotFoundError)
  })
})
