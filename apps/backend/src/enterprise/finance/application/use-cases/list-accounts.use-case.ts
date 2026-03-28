import type {
  AccountRepository,
  ListAccountsFilters,
} from '@/enterprise/finance/domain/account.repository'

export class ListAccountsUseCase {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(filters: ListAccountsFilters = {}) {
    return this.accountRepository.findAll({
      ...filters,
      limit: filters.limit ?? 100,
      skip: filters.skip ?? 0,
    })
  }
}
