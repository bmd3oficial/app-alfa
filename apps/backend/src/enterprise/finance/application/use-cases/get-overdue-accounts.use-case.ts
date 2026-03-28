import type { AccountType } from '@/enterprise/finance/domain/account.entity'
import type { AccountRepository } from '@/enterprise/finance/domain/account.repository'

export interface GetOverdueAccountsInput {
  accountType?: AccountType
}

export class GetOverdueAccountsUseCase {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(input: GetOverdueAccountsInput = {}) {
    return this.accountRepository.findOverdue(input.accountType)
  }
}
