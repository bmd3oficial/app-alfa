import { beforeEach, describe, expect, it } from 'bun:test'
import { BulkActionAccountsUseCase } from '@/enterprise/finance/application/use-cases/bulk-action-accounts.use-case'
import { InvalidBulkActionError } from '@/enterprise/finance/domain/errors/account.errors'
import { createAccount, resetAccountFactory } from '../../../../factories/account.factory'
import { createMockAccountRepository } from '../../../../mocks/account.repository.mock'

describe('BulkActionAccountsUseCase', () => {
  let useCase: BulkActionAccountsUseCase
  let mockRepo: ReturnType<typeof createMockAccountRepository>

  beforeEach(() => {
    resetAccountFactory()
    mockRepo = createMockAccountRepository()
    useCase = new BulkActionAccountsUseCase(mockRepo)
  })

  describe('mark_paid action', () => {
    it('should bulk mark accounts as paid', async () => {
      mockRepo._setBulkMarkAsPaidResult(3)

      const result = await useCase.execute({
        action: 'mark_paid',
        accountIds: [1, 2, 3],
        userId: 'user-1',
      })

      expect(result.message).toBe('3 accounts marked as paid')
      expect(result.count).toBe(3)
      expect(mockRepo.bulkMarkAsPaid).toHaveBeenCalledTimes(1)
    })

    it('should handle zero accounts marked as paid', async () => {
      mockRepo._setBulkMarkAsPaidResult(0)

      const result = await useCase.execute({
        action: 'mark_paid',
        accountIds: [999],
        userId: 'user-1',
      })

      expect(result.count).toBe(0)
    })
  })

  describe('delete action', () => {
    it('should bulk delete accounts', async () => {
      mockRepo._setBulkDeleteResult(2)

      const result = await useCase.execute({
        action: 'delete',
        accountIds: [1, 2],
        userId: 'user-1',
      })

      expect(result.message).toBe('2 accounts deleted')
      expect(result.count).toBe(2)
      expect(mockRepo.bulkDelete).toHaveBeenCalledTimes(1)
    })
  })

  describe('generate_ticket action', () => {
    it('should generate tickets for all found accounts', async () => {
      const accounts = [
        createAccount({ id: 1, transactionType: 'Despesa', value: '100.00' }),
        createAccount({ id: 2, transactionType: 'Receita', value: '200.00' }),
      ]

      const callCount = 0
      ;(mockRepo.findById as Function).mockImplementation(async (id: number) => {
        return accounts.find((a) => a.id === id) ?? null
      })

      const result = await useCase.execute({
        action: 'generate_ticket',
        accountIds: [1, 2],
        userId: 'user-1',
      })

      expect(result.message).toBe('2 tickets generated')
      expect(result.count).toBe(2)
      expect((result as any).tickets).toHaveLength(2)
    })

    it('should skip accounts not found', async () => {
      const account = createAccount({ id: 1, value: '100.00' })
      ;(mockRepo.findById as Function).mockImplementation(async (id: number) => {
        if (id === 1) return account
        return null
      })

      const result = await useCase.execute({
        action: 'generate_ticket',
        accountIds: [1, 999],
        userId: 'user-1',
      })

      expect(result.count).toBe(1)
      expect((result as any).tickets).toHaveLength(1)
    })

    it('should include account details in each ticket', async () => {
      const account = createAccount({
        id: 5,
        transactionType: 'Despesa',
        responsible: 'Admin',
        value: '750.00',
        dueDate: new Date('2026-04-01'),
        provider: 'Supplier X',
      })
      ;(mockRepo.findById as Function).mockImplementation(async () => account)

      const result = await useCase.execute({
        action: 'generate_ticket',
        accountIds: [5],
        userId: 'user-1',
      })

      const ticket = (result as any).tickets[0]
      expect(ticket.account_id).toBe(5)
      expect(ticket.transaction_type).toBe('Despesa')
      expect(ticket.responsible).toBe('Admin')
      expect(ticket.value).toBe('750.00')
      expect(ticket.provider).toBe('Supplier X')
    })
  })

  describe('invalid action', () => {
    it('should throw InvalidBulkActionError for unknown action', async () => {
      await expect(
        useCase.execute({
          action: 'invalid_action',
          accountIds: [1],
          userId: 'user-1',
        })
      ).rejects.toThrow(InvalidBulkActionError)
    })
  })
})
