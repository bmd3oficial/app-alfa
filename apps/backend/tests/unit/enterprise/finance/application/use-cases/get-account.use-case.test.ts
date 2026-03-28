import { beforeEach, describe, expect, it } from 'bun:test'
import { GetAccountUseCase } from '@/enterprise/finance/application/use-cases/get-account.use-case'
import { AccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'
import { createAccount, resetAccountFactory } from '../../../../factories/account.factory'
import { createMockAccountRepository } from '../../../../mocks/account.repository.mock'

describe('GetAccountUseCase', () => {
  let useCase: GetAccountUseCase
  let mockRepo: ReturnType<typeof createMockAccountRepository>

  beforeEach(() => {
    resetAccountFactory()
    mockRepo = createMockAccountRepository()
    useCase = new GetAccountUseCase(mockRepo)
  })

  it('should return account by id', async () => {
    const account = createAccount({ id: 1 })
    mockRepo._setFindByIdResult(account)

    const result = await useCase.execute({ accountId: 1 })

    expect(result).toEqual(account)
    expect(mockRepo.findById).toHaveBeenCalledTimes(1)
  })

  it('should throw AccountNotFoundError when account does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ accountId: 999 })).rejects.toThrow(AccountNotFoundError)
  })

  it('should pass correct id to repository', async () => {
    const account = createAccount({ id: 42 })
    mockRepo._setFindByIdResult(account)

    await useCase.execute({ accountId: 42 })

    const callArgs = (mockRepo.findById as Function).mock.calls[0]
    expect(callArgs[0]).toBe(42)
  })
})
