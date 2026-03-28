import type { AccountRepository } from '@/enterprise/finance/domain/account.repository'
import { AccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'

export interface ListAccountAttachmentsInput {
  accountId: number
}

export class ListAccountAttachmentsUseCase {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(input: ListAccountAttachmentsInput) {
    const account = await this.accountRepository.findById(input.accountId)
    if (!account) {
      throw new AccountNotFoundError(input.accountId)
    }

    return this.accountRepository.findAttachmentsByAccountId(input.accountId)
  }
}
