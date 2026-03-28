import { beforeEach, describe, expect, it } from 'bun:test'
import { DeleteClientUseCase } from '@/enterprise/clients/application/use-cases/delete-client.use-case'
import { ClientNotFoundError } from '@/enterprise/clients/domain/errors/client.errors'
import { createClient, resetClientFactory } from '../../../../factories/client.factory'
import { createMockClientRepository } from '../../../../mocks/client.repository.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('DeleteClientUseCase', () => {
  const mockRepo = createMockClientRepository()
  const mockUow = createMockUnitOfWork()
  const mockEventBus = createMockEventBus()
  let useCase: DeleteClientUseCase

  beforeEach(() => {
    mockRepo._reset()
    mockUow._reset()
    mockEventBus._reset()
    resetClientFactory()
    useCase = new DeleteClientUseCase(mockRepo, mockUow, mockEventBus)
  })

  it('soft-deletes a client successfully', async () => {
    const client = createClient()
    mockRepo._setTxFindByIdResult(client)
    mockRepo._setTxSoftDeleteResult(true)

    const result = await useCase.execute({ clientId: client.id })

    expect(result).toEqual({ deleted: true, clientId: client.id })
    expect(mockRepo.txSoftDelete).toHaveBeenCalledTimes(1)
    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
  })

  it('throws ClientNotFoundError when client does not exist', async () => {
    mockRepo._setTxFindByIdResult(null)

    await expect(useCase.execute({ clientId: 999 })).rejects.toBeInstanceOf(ClientNotFoundError)
  })

  it('uses transaction for atomicity', async () => {
    const client = createClient()
    mockRepo._setTxFindByIdResult(client)
    mockRepo._setTxSoftDeleteResult(true)

    await useCase.execute({ clientId: client.id })

    expect(mockUow._getTransactionCount()).toBe(1)
  })
})
