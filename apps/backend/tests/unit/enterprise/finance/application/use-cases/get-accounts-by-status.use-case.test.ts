import { beforeEach, describe, expect, it } from 'bun:test'
import { GetAccountsByStatusUseCase } from '@/enterprise/finance/application/use-cases/get-accounts-by-status.use-case'
import { createAccount, resetAccountFactory } from '../../../../factories/account.factory'
import { createMockAccountRepository } from '../../../../mocks/account.repository.mock'

describe('GetAccountsByStatusUseCase', () => {
  let useCase: GetAccountsByStatusUseCase
  let mockRepo: ReturnType<typeof createMockAccountRepository>

  beforeEach(() => {
    resetAccountFactory()
    mockRepo = createMockAccountRepository()
    useCase = new GetAccountsByStatusUseCase(mockRepo)
  })

  it('should return accounts by status', async () => {
    const accounts = [
      createAccount({ id: 1, status: 'Pendente' }),
      createAccount({ id: 2, status: 'Pendente' }),
    ]
    mockRepo._setFindByStatusResult(accounts)

    const result = await useCase.execute({ status: 'Pendente' })

    expect(result).toEqual(accounts)
    expect(mockRepo.findByStatus).toHaveBeenCalledTimes(1)
  })

  it('should filter by accountType when provided', async () => {
    mockRepo._setFindByStatusResult([])

    await useCase.execute({ status: 'Pago', accountType: 'pagar' })

    const callArgs = (mockRepo.findByStatus as Function).mock.calls[0]
    expect(callArgs[0]).toBe('Pago')
    expect(callArgs[1]).toBe('pagar')
  })

  it('should return empty array when no accounts match', async () => {
    mockRepo._setFindByStatusResult([])

    const result = await useCase.execute({ status: 'Cancelado' })

    expect(result).toEqual([])
  })
})
