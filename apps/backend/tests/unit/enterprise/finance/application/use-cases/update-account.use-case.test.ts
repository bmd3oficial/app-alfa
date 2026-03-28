import { beforeEach, describe, expect, it } from 'bun:test'
import { UpdateAccountUseCase } from '@/enterprise/finance/application/use-cases/update-account.use-case'
import { AccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'
import { ACCOUNT_UPDATED_EVENT } from '@/enterprise/finance/domain/events/account.events'
import { createAccount, resetAccountFactory } from '../../../../factories/account.factory'
import { createMockAccountRepository } from '../../../../mocks/account.repository.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('UpdateAccountUseCase', () => {
  let useCase: UpdateAccountUseCase
  let mockRepo: ReturnType<typeof createMockAccountRepository>
  let mockEventBus: ReturnType<typeof createMockEventBus>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetAccountFactory()
    mockRepo = createMockAccountRepository()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()
    useCase = new UpdateAccountUseCase(mockRepo, mockUow, mockEventBus)
  })

  it('should update account and publish event', async () => {
    const existing = createAccount({ id: 1 })
    const updated = createAccount({ id: 1, value: '2000.00' })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setUpdateResult(updated)

    const result = await useCase.execute({
      accountId: 1,
      data: { value: '2000.00' },
      userId: 'user-1',
    })

    expect(result).toEqual(updated)
    expect(mockRepo.txFindById).toHaveBeenCalledTimes(1)
    expect(mockRepo.txUpdate).toHaveBeenCalledTimes(1)
    expect(mockUow._getTransactionCount()).toBe(1)

    const events = mockEventBus._getPublishedEvents()
    expect(events).toHaveLength(1)
    expect(events[0].eventName).toBe(ACCOUNT_UPDATED_EVENT)
    expect(events[0].aggregateId).toBe('1')
  })

  it('should throw AccountNotFoundError when account does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(
      useCase.execute({
        accountId: 999,
        data: { value: '100.00' },
        userId: 'user-1',
      })
    ).rejects.toThrow(AccountNotFoundError)
  })

  it('should throw AccountNotFoundError when update returns null', async () => {
    const existing = createAccount({ id: 1 })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setUpdateResult(null)

    await expect(
      useCase.execute({
        accountId: 1,
        data: { value: '100.00' },
        userId: 'user-1',
      })
    ).rejects.toThrow(AccountNotFoundError)
  })

  it('should convert dueDate string to Date in update data', async () => {
    const existing = createAccount({ id: 1 })
    const updated = createAccount({ id: 1 })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setUpdateResult(updated)

    await useCase.execute({
      accountId: 1,
      data: { dueDate: '2026-04-01' },
      userId: 'user-1',
    })

    const callArgs = (mockRepo.txUpdate as Function).mock.calls[0]
    expect(callArgs[2].dueDate).toBeInstanceOf(Date)
  })

  it('should convert paymentDate string to Date', async () => {
    const existing = createAccount({ id: 1 })
    const updated = createAccount({ id: 1 })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setUpdateResult(updated)

    await useCase.execute({
      accountId: 1,
      data: { paymentDate: '2026-03-10' },
      userId: 'user-1',
    })

    const callArgs = (mockRepo.txUpdate as Function).mock.calls[0]
    expect(callArgs[2].paymentDate).toBeInstanceOf(Date)
  })

  it('should set paymentDate to null when explicitly null', async () => {
    const existing = createAccount({ id: 1 })
    const updated = createAccount({ id: 1 })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setUpdateResult(updated)

    await useCase.execute({
      accountId: 1,
      data: { paymentDate: null },
      userId: 'user-1',
    })

    const callArgs = (mockRepo.txUpdate as Function).mock.calls[0]
    expect(callArgs[2].paymentDate).toBeNull()
  })

  it('should include changes in event payload', async () => {
    const existing = createAccount({ id: 1 })
    const updated = createAccount({ id: 1, value: '5000.00', status: 'Pago' })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setUpdateResult(updated)

    await useCase.execute({
      accountId: 1,
      data: { value: '5000.00', status: 'Pago' },
      userId: 'user-1',
    })

    const events = mockEventBus._getPublishedEvents()
    const payload = events[0].payload as Record<string, unknown>
    expect(payload.accountId).toBe(1)
    expect(payload.userId).toBe('user-1')
    expect(payload.changes).toEqual({ value: '5000.00', status: 'Pago' })
  })
})
