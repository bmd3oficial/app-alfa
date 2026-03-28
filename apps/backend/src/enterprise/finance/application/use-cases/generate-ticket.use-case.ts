import type { AccountRepository } from '@/enterprise/finance/domain/account.repository'
import { AccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'

export interface GenerateTicketInput {
  accountId: number
  generatedBy: string
}

export class GenerateTicketUseCase {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(input: GenerateTicketInput) {
    const account = await this.accountRepository.findById(input.accountId)
    if (!account) {
      throw new AccountNotFoundError(input.accountId)
    }

    const now = new Date()
    const ticketNumber = `TKT-${String(account.id).padStart(6, '0')}-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`

    return {
      message: 'Ticket generated successfully',
      ticket: {
        account_id: account.id,
        transaction_type: account.transactionType,
        responsible: account.responsible,
        value: account.value,
        due_date: account.dueDate.toISOString(),
        provider: account.provider,
        status: account.status,
        description: account.description,
        generated_at: now.toISOString(),
        generated_by: input.generatedBy,
        ticket_number: ticketNumber,
      },
    }
  }
}
