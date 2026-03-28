import type { AccountRepository } from '@/enterprise/finance/domain/account.repository'
import { AccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'

export interface GetAccountInput {
  accountId: number
}

export class GetAccountUseCase {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(input: GetAccountInput) {
    const account = await this.accountRepository.findById(input.accountId)

    if (!account) {
      throw new AccountNotFoundError(input.accountId)
    }

    return account
  }
}
