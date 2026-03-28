import type { BankAccount } from '@/enterprise/finance/domain/account.entity'
import type {
  BankAccountRepository,
  CreateBankAccountInput,
  UpdateBankAccountInput,
} from '@/enterprise/finance/domain/account.repository'
import { BankAccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'

export class ListBankAccountsUseCase {
  constructor(private readonly bankAccountRepository: BankAccountRepository) {}

  async execute(options?: {
    activeOnly?: boolean
    search?: string
    skip?: number
    limit?: number
  }) {
    return this.bankAccountRepository.findAll(options)
  }
}

export class GetBankAccountUseCase {
  constructor(private readonly bankAccountRepository: BankAccountRepository) {}

  async execute(id: number): Promise<BankAccount> {
    const bankAccount = await this.bankAccountRepository.findById(id)
    if (!bankAccount) {
      throw new BankAccountNotFoundError(id)
    }
    return bankAccount
  }
}

export class CreateBankAccountUseCase {
  constructor(private readonly bankAccountRepository: BankAccountRepository) {}

  async execute(input: CreateBankAccountInput): Promise<BankAccount> {
    return this.bankAccountRepository.create(input)
  }
}

export class UpdateBankAccountUseCase {
  constructor(private readonly bankAccountRepository: BankAccountRepository) {}

  async execute(id: number, input: UpdateBankAccountInput): Promise<BankAccount> {
    const updated = await this.bankAccountRepository.update(id, input)
    if (!updated) {
      throw new BankAccountNotFoundError(id)
    }
    return updated
  }
}

export class DeleteBankAccountUseCase {
  constructor(private readonly bankAccountRepository: BankAccountRepository) {}

  async execute(id: number) {
    const deleted = await this.bankAccountRepository.delete(id)
    if (!deleted) {
      throw new BankAccountNotFoundError(id)
    }
    return { deleted, bankAccountId: id }
  }
}
