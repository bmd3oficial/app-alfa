import { beforeEach, describe, expect, it } from 'bun:test'
import { MarkAccountAsPaidUseCase } from '@/enterprise/finance/application/use-cases/mark-account-as-paid.use-case'
import { AccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'
import { ACCOUNT_MARKED_AS_PAID_EVENT } from '@/enterprise/finance/domain/events/account.events'
import { createAccount, resetAccountFactory } from '../../../../factories/account.factory'
import { createMockAccountRepository } from '../../../../mocks/account.repository.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('MarkAccountAsPaidUseCase', () => {
  let useCase: MarkAccountAsPaidUseCase
  let mockRepo: ReturnType<typeof createMockAccountRepository>
  let mockEventBus: ReturnType<typeof createMockEventBus>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetAccountFactory()
    mockRepo = createMockAccountRepository()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()
    useCase = new MarkAccountAsPaidUseCase(mockRepo, mockUow, mockEventBus)
  })

  it('should mark account as paid and publish event', async () => {
    const existing = createAccount({ id: 1, status: 'Pendente' })
    const paid = createAccount({ id: 1, status: 'Pago', paidAt: new Date() })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setMarkAsPaidResult(paid)

    const result = await useCase.execute({ accountId: 1, userId: 'user-1' })

    expect(result).toEqual(paid)
    expect(mockRepo.txFindById).toHaveBeenCalledTimes(1)
    expect(mockRepo.txMarkAsPaid).toHaveBeenCalledTimes(1)
    expect(mockUow._getTransactionCount()).toBe(1)

    const events = mockEventBus._getPublishedEvents()
    expect(events).toHaveLength(1)
    expect(events[0].eventName).toBe(ACCOUNT_MARKED_AS_PAID_EVENT)
    expect(events[0].aggregateId).toBe('1')
  })

  it('should throw AccountNotFoundError when account does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ accountId: 999, userId: 'user-1' })).rejects.toThrow(
      AccountNotFoundError
    )
  })

  it('should throw AccountNotFoundError when markAsPaid returns null', async () => {
    const existing = createAccount({ id: 1 })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setMarkAsPaidResult(null)

    await expect(useCase.execute({ accountId: 1, userId: 'user-1' })).rejects.toThrow(
      AccountNotFoundError
    )
  })

  it('should include paidAt in event payload', async () => {
    const paidAt = new Date('2026-03-15T10:00:00Z')
    const existing = createAccount({ id: 1 })
    const paid = createAccount({ id: 1, status: 'Pago', paidAt })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setMarkAsPaidResult(paid)

    await useCase.execute({ accountId: 1, userId: 'user-1' })

    const events = mockEventBus._getPublishedEvents()
    const payload = events[0].payload as Record<string, unknown>
    expect(payload.accountId).toBe(1)
    expect(payload.paidAt).toBe(paidAt.toISOString())
    expect(payload.userId).toBe('user-1')
  })
})
