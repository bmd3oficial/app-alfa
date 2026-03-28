import { beforeEach, describe, expect, it } from 'bun:test'
import { DeleteAccountUseCase } from '@/enterprise/finance/application/use-cases/delete-account.use-case'
import { AccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'
import { ACCOUNT_DELETED_EVENT } from '@/enterprise/finance/domain/events/account.events'
import { createAccount, resetAccountFactory } from '../../../../factories/account.factory'
import { createMockAccountRepository } from '../../../../mocks/account.repository.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('DeleteAccountUseCase', () => {
  let useCase: DeleteAccountUseCase
  let mockRepo: ReturnType<typeof createMockAccountRepository>
  let mockEventBus: ReturnType<typeof createMockEventBus>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetAccountFactory()
    mockRepo = createMockAccountRepository()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()
    useCase = new DeleteAccountUseCase(mockRepo, mockUow, mockEventBus)
  })

  it('should delete account and publish event', async () => {
    const existing = createAccount({ id: 1 })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setDeleteResult(true)

    const result = await useCase.execute({ accountId: 1, userId: 'user-1' })

    expect(result).toEqual({ deleted: true, accountId: 1 })
    expect(mockRepo.txFindById).toHaveBeenCalledTimes(1)
    expect(mockRepo.txDelete).toHaveBeenCalledTimes(1)
    expect(mockUow._getTransactionCount()).toBe(1)

    const events = mockEventBus._getPublishedEvents()
    expect(events).toHaveLength(1)
    expect(events[0].eventName).toBe(ACCOUNT_DELETED_EVENT)
    expect(events[0].aggregateId).toBe('1')
  })

  it('should throw AccountNotFoundError when account does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ accountId: 999, userId: 'user-1' })).rejects.toThrow(
      AccountNotFoundError
    )
  })

  it('should not publish event when delete returns false', async () => {
    const existing = createAccount({ id: 1 })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setDeleteResult(false)

    const result = await useCase.execute({ accountId: 1, userId: 'user-1' })

    expect(result).toEqual({ deleted: false, accountId: 1 })

    const events = mockEventBus._getPublishedEvents()
    expect(events).toHaveLength(0)
  })

  it('should include userId in event payload', async () => {
    const existing = createAccount({ id: 5 })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setDeleteResult(true)

    await useCase.execute({ accountId: 5, userId: 'user-abc' })

    const events = mockEventBus._getPublishedEvents()
    const payload = events[0].payload as Record<string, unknown>
    expect(payload.accountId).toBe(5)
    expect(payload.userId).toBe('user-abc')
  })
})
