import type { AccountRepository } from '@/enterprise/finance/domain/account.repository'
import { InvalidBulkActionError } from '@/enterprise/finance/domain/errors/account.errors'

export interface BulkActionAccountsInput {
  action: string
  accountIds: number[]
  userId: string
}

export class BulkActionAccountsUseCase {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(input: BulkActionAccountsInput) {
    if (input.action === 'mark_paid') {
      const count = await this.accountRepository.bulkMarkAsPaid(input.accountIds)
      return { message: `${count} accounts marked as paid`, count }
    }

    if (input.action === 'delete') {
      const count = await this.accountRepository.bulkDelete(input.accountIds)
      return { message: `${count} accounts deleted`, count }
    }

    if (input.action === 'generate_ticket') {
      const tickets = []
      for (const accountId of input.accountIds) {
        const account = await this.accountRepository.findById(accountId)
        if (account) {
          tickets.push({
            account_id: account.id,
            transaction_type: account.transactionType,
            responsible: account.responsible,
            value: account.value,
            due_date: account.dueDate.toISOString(),
            provider: account.provider,
            generated_at: new Date().toISOString(),
          })
        }
      }
      return {
        message: `${tickets.length} tickets generated`,
        tickets,
        count: tickets.length,
      }
    }

    throw new InvalidBulkActionError(input.action)
  }
}
