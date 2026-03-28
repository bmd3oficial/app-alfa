import { beforeEach, describe, expect, it } from 'bun:test'
import { ListAccountsUseCase } from '@/enterprise/finance/application/use-cases/list-accounts.use-case'
import { createAccount, resetAccountFactory } from '../../../../factories/account.factory'
import { createMockAccountRepository } from '../../../../mocks/account.repository.mock'

describe('ListAccountsUseCase', () => {
  let useCase: ListAccountsUseCase
  let mockRepo: ReturnType<typeof createMockAccountRepository>

  beforeEach(() => {
    resetAccountFactory()
    mockRepo = createMockAccountRepository()
    useCase = new ListAccountsUseCase(mockRepo)
  })

  it('should return all accounts', async () => {
    const accounts = [createAccount({ id: 1 }), createAccount({ id: 2 })]
    mockRepo._setFindAllResult(accounts)

    const result = await useCase.execute()

    expect(result).toEqual(accounts)
    expect(mockRepo.findAll).toHaveBeenCalledTimes(1)
  })

  it('should apply default limit and skip', async () => {
    mockRepo._setFindAllResult([])

    await useCase.execute()

    const callArgs = (mockRepo.findAll as Function).mock.calls[0]
    expect(callArgs[0].limit).toBe(100)
    expect(callArgs[0].skip).toBe(0)
  })

  it('should pass custom filters to repository', async () => {
    mockRepo._setFindAllResult([])

    await useCase.execute({
      accountType: 'pagar',
      status: 'Pendente',
      search: 'test',
      limit: 50,
      skip: 10,
    })

    const callArgs = (mockRepo.findAll as Function).mock.calls[0]
    expect(callArgs[0].accountType).toBe('pagar')
    expect(callArgs[0].status).toBe('Pendente')
    expect(callArgs[0].search).toBe('test')
    expect(callArgs[0].limit).toBe(50)
    expect(callArgs[0].skip).toBe(10)
  })

  it('should return empty array when no accounts found', async () => {
    mockRepo._setFindAllResult([])

    const result = await useCase.execute()

    expect(result).toEqual([])
  })
})
