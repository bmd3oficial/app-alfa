import { beforeEach, describe, expect, it } from 'bun:test'
import {
  CreateBankAccountUseCase,
  DeleteBankAccountUseCase,
  GetBankAccountUseCase,
  ListBankAccountsUseCase,
  UpdateBankAccountUseCase,
} from '@/enterprise/finance/application/use-cases/bank-accounts-crud.use-case'
import { BankAccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'
import {
  createBankAccount,
  resetBankAccountFactory,
} from '../../../../factories/finance-catalog.factory'
import { createMockBankAccountRepository } from '../../../../mocks/bank-account.repository.mock'

describe('Bank Accounts CRUD Use Cases', () => {
  let mockRepo: ReturnType<typeof createMockBankAccountRepository>

  beforeEach(() => {
    resetBankAccountFactory()
    mockRepo = createMockBankAccountRepository()
  })

  describe('ListBankAccountsUseCase', () => {
    let useCase: ListBankAccountsUseCase

    beforeEach(() => {
      useCase = new ListBankAccountsUseCase(mockRepo)
    })

    it('should return all bank accounts', async () => {
      const accounts = [createBankAccount({ id: 1 }), createBankAccount({ id: 2 })]
      mockRepo._setFindAllResult(accounts)

      const result = await useCase.execute()

      expect(result).toEqual(accounts)
      expect(mockRepo.findAll).toHaveBeenCalledTimes(1)
    })

    it('should pass options including search to repository', async () => {
      mockRepo._setFindAllResult([])

      await useCase.execute({ activeOnly: true, search: 'Itau', skip: 0, limit: 20 })

      const callArgs = (mockRepo.findAll as Function).mock.calls[0]
      expect(callArgs[0]).toEqual({ activeOnly: true, search: 'Itau', skip: 0, limit: 20 })
    })

    it('should return empty array when no bank accounts', async () => {
      mockRepo._setFindAllResult([])

      const result = await useCase.execute()

      expect(result).toEqual([])
    })
  })

  describe('GetBankAccountUseCase', () => {
    let useCase: GetBankAccountUseCase

    beforeEach(() => {
      useCase = new GetBankAccountUseCase(mockRepo)
    })

    it('should return bank account by id', async () => {
      const bankAccount = createBankAccount({ id: 1, bankName: 'Banco do Brasil' })
      mockRepo._setFindByIdResult(bankAccount)

      const result = await useCase.execute(1)

      expect(result).toEqual(bankAccount)
    })

    it('should throw BankAccountNotFoundError when not found', async () => {
      mockRepo._setFindByIdResult(null)

      await expect(useCase.execute(999)).rejects.toThrow(BankAccountNotFoundError)
    })
  })

  describe('CreateBankAccountUseCase', () => {
    let useCase: CreateBankAccountUseCase

    beforeEach(() => {
      useCase = new CreateBankAccountUseCase(mockRepo)
    })

    it('should create bank account', async () => {
      const created = createBankAccount({
        id: 1,
        bankName: 'Itau',
        accountNumber: '12345-6',
        agency: '0001',
        accountType: 'Corrente',
      })
      mockRepo._setCreateResult(created)

      const result = await useCase.execute({
        bankName: 'Itau',
        accountNumber: '12345-6',
        agency: '0001',
        accountType: 'Corrente',
      })

      expect(result).toEqual(created)
      expect(mockRepo.create).toHaveBeenCalledTimes(1)
    })
  })

  describe('UpdateBankAccountUseCase', () => {
    let useCase: UpdateBankAccountUseCase

    beforeEach(() => {
      useCase = new UpdateBankAccountUseCase(mockRepo)
    })

    it('should update bank account', async () => {
      const updated = createBankAccount({ id: 1, bankName: 'Bradesco' })
      mockRepo._setUpdateResult(updated)

      const result = await useCase.execute(1, { bankName: 'Bradesco' })

      expect(result).toEqual(updated)
    })

    it('should throw BankAccountNotFoundError when update returns null', async () => {
      mockRepo._setUpdateResult(null)

      await expect(useCase.execute(999, { bankName: 'Test' })).rejects.toThrow(
        BankAccountNotFoundError
      )
    })
  })

  describe('DeleteBankAccountUseCase', () => {
    let useCase: DeleteBankAccountUseCase

    beforeEach(() => {
      useCase = new DeleteBankAccountUseCase(mockRepo)
    })

    it('should delete bank account', async () => {
      mockRepo._setDeleteResult(true)

      const result = await useCase.execute(1)

      expect(result).toEqual({ deleted: true, bankAccountId: 1 })
    })

    it('should throw BankAccountNotFoundError when delete returns false', async () => {
      mockRepo._setDeleteResult(false)

      await expect(useCase.execute(999)).rejects.toThrow(BankAccountNotFoundError)
    })
  })
})
