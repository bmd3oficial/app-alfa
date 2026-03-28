import { beforeEach, describe, expect, it } from 'bun:test'
import { GetClientStatsUseCase } from '@/enterprise/clients/application/use-cases/get-client-stats.use-case'
import { ClientNotFoundError } from '@/enterprise/clients/domain/errors/client.errors'
import { createClientStats, resetClientFactory } from '../../../../factories/client.factory'
import { createMockClientRepository } from '../../../../mocks/client.repository.mock'

describe('GetClientStatsUseCase', () => {
  const mockRepo = createMockClientRepository()
  let useCase: GetClientStatsUseCase

  beforeEach(() => {
    mockRepo._reset()
    resetClientFactory()
    useCase = new GetClientStatsUseCase(mockRepo)
  })

  it('returns client stats', async () => {
    const stats = createClientStats({ clientId: 1 })
    mockRepo._setGetStatsResult(stats)

    const result = await useCase.execute({ clientId: 1 })

    expect(result).toEqual(stats)
    expect(mockRepo.getStats).toHaveBeenCalledWith(1)
  })

  it('throws ClientNotFoundError when stats not found', async () => {
    mockRepo._setGetStatsResult(null)

    await expect(useCase.execute({ clientId: 999 })).rejects.toBeInstanceOf(ClientNotFoundError)
  })
})
