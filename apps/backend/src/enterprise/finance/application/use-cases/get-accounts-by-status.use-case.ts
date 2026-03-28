import type { AccountStatus, AccountType } from '@/enterprise/finance/domain/account.entity'
import type { AccountRepository } from '@/enterprise/finance/domain/account.repository'

export interface GetAccountsByStatusInput {
  status: AccountStatus
  accountType?: AccountType
}

export class GetAccountsByStatusUseCase {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(input: GetAccountsByStatusInput) {
    return this.accountRepository.findByStatus(input.status, input.accountType)
  }
}
