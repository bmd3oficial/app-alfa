import { beforeEach, describe, expect, it } from 'bun:test'
import { GetOverdueAccountsUseCase } from '@/enterprise/finance/application/use-cases/get-overdue-accounts.use-case'
import { createAccount, resetAccountFactory } from '../../../../factories/account.factory'
import { createMockAccountRepository } from '../../../../mocks/account.repository.mock'

describe('GetOverdueAccountsUseCase', () => {
  let useCase: GetOverdueAccountsUseCase
  let mockRepo: ReturnType<typeof createMockAccountRepository>

  beforeEach(() => {
    resetAccountFactory()
    mockRepo = createMockAccountRepository()
    useCase = new GetOverdueAccountsUseCase(mockRepo)
  })

  it('should return overdue accounts', async () => {
    const accounts = [
      createAccount({ id: 1, status: 'Vencido' }),
      createAccount({ id: 2, status: 'Vencido' }),
    ]
    mockRepo._setFindOverdueResult(accounts)

    const result = await useCase.execute()

    expect(result).toEqual(accounts)
    expect(mockRepo.findOverdue).toHaveBeenCalledTimes(1)
  })

  it('should filter by accountType when provided', async () => {
    mockRepo._setFindOverdueResult([])

    await useCase.execute({ accountType: 'receber' })

    const callArgs = (mockRepo.findOverdue as Function).mock.calls[0]
    expect(callArgs[0]).toBe('receber')
  })

  it('should return empty array when no overdue accounts exist', async () => {
    mockRepo._setFindOverdueResult([])

    const result = await useCase.execute()

    expect(result).toEqual([])
  })

  it('should work with default empty input', async () => {
    mockRepo._setFindOverdueResult([])

    await useCase.execute({})

    const callArgs = (mockRepo.findOverdue as Function).mock.calls[0]
    expect(callArgs[0]).toBeUndefined()
  })
})
