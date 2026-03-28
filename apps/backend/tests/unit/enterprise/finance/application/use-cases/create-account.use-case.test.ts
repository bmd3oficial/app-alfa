import { beforeEach, describe, expect, it } from 'bun:test'
import { CreateAccountUseCase } from '@/enterprise/finance/application/use-cases/create-account.use-case'
import { ACCOUNT_CREATED_EVENT } from '@/enterprise/finance/domain/events/account.events'
import { createAccount, resetAccountFactory } from '../../../../factories/account.factory'
import { createMockAccountRepository } from '../../../../mocks/account.repository.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('CreateAccountUseCase', () => {
  let useCase: CreateAccountUseCase
  let mockRepo: ReturnType<typeof createMockAccountRepository>
  let mockEventBus: ReturnType<typeof createMockEventBus>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetAccountFactory()
    mockRepo = createMockAccountRepository()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()
    useCase = new CreateAccountUseCase(mockRepo, mockUow, mockEventBus)
  })

  it('should create account and publish event', async () => {
    const created = createAccount({
      id: 1,
      accountType: 'pagar',
      value: '1500.00',
      provider: 'Fornecedor A',
    })
    mockRepo._setCreateResult(created)

    const result = await useCase.execute({
      transactionType: 'Despesa',
      responsible: 'Responsible 1',
      value: '1500.00',
      dueDate: '2026-03-15',
      provider: 'Fornecedor A',
      accountType: 'pagar',
      userId: 'user-1',
    })

    expect(result).toEqual(created)
    expect(mockRepo.txCreate).toHaveBeenCalledTimes(1)
    expect(mockUow._getTransactionCount()).toBe(1)

    const events = mockEventBus._getPublishedEvents()
    expect(events).toHaveLength(1)
    expect(events[0].eventName).toBe(ACCOUNT_CREATED_EVENT)
    expect(events[0].aggregateId).toBe('1')
  })

  it('should set default status to Pendente when not provided', async () => {
    const created = createAccount({ id: 2, status: 'Pendente' })
    mockRepo._setCreateResult(created)

    await useCase.execute({
      transactionType: 'Despesa',
      responsible: 'Responsible 2',
      value: '500.00',
      dueDate: '2026-03-15',
      provider: 'Provider 2',
      accountType: 'pagar',
      userId: 'user-2',
    })

    const callArgs = (mockRepo.txCreate as Function).mock.calls[0]
    expect(callArgs[1].status).toBe('Pendente')
  })

  it('should convert dueDate string to Date', async () => {
    const created = createAccount({ id: 3 })
    mockRepo._setCreateResult(created)

    await useCase.execute({
      transactionType: 'Receita',
      responsible: 'Responsible 3',
      value: '2000.00',
      dueDate: '2026-04-01',
      provider: 'Provider 3',
      accountType: 'receber',
      userId: 'user-3',
    })

    const callArgs = (mockRepo.txCreate as Function).mock.calls[0]
    expect(callArgs[1].dueDate).toBeInstanceOf(Date)
  })

  it('should set default values for optional numeric fields', async () => {
    const created = createAccount({ id: 4 })
    mockRepo._setCreateResult(created)

    await useCase.execute({
      transactionType: 'Despesa',
      responsible: 'Responsible 4',
      value: '100.00',
      dueDate: '2026-03-15',
      provider: 'Provider 4',
      accountType: 'pagar',
      userId: 'user-4',
    })

    const callArgs = (mockRepo.txCreate as Function).mock.calls[0]
    expect(callArgs[1].interest).toBe('0')
    expect(callArgs[1].fine).toBe('0')
    expect(callArgs[1].discount).toBe('0')
  })

  it('should include correct payload in published event', async () => {
    const created = createAccount({
      id: 5,
      accountType: 'receber',
      value: '3000.00',
      provider: 'Client X',
      userId: 'user-5',
    })
    mockRepo._setCreateResult(created)

    await useCase.execute({
      transactionType: 'Receita',
      responsible: 'Responsible 5',
      value: '3000.00',
      dueDate: '2026-03-15',
      provider: 'Client X',
      accountType: 'receber',
      userId: 'user-5',
    })

    const events = mockEventBus._getPublishedEvents()
    const payload = events[0].payload as Record<string, unknown>
    expect(payload.accountId).toBe(5)
    expect(payload.accountType).toBe('receber')
    expect(payload.value).toBe('3000.00')
    expect(payload.provider).toBe('Client X')
    expect(payload.userId).toBe('user-5')
  })

  it('should handle paymentDate conversion', async () => {
    const created = createAccount({ id: 6 })
    mockRepo._setCreateResult(created)

    await useCase.execute({
      transactionType: 'Despesa',
      responsible: 'Responsible 6',
      value: '500.00',
      dueDate: '2026-03-15',
      provider: 'Provider 6',
      accountType: 'pagar',
      paymentDate: '2026-03-10',
      userId: 'user-6',
    })

    const callArgs = (mockRepo.txCreate as Function).mock.calls[0]
    expect(callArgs[1].paymentDate).toBeInstanceOf(Date)
  })
})
