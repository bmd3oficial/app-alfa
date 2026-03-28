import type {
  Account,
  AccountStatus,
  AccountType,
} from '@/enterprise/finance/domain/account.entity'
import type { AccountRepository } from '@/enterprise/finance/domain/account.repository'
import { AccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'
import { createAccountUpdatedEvent } from '@/enterprise/finance/domain/events/account.events'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

export interface UpdateAccountUseCaseInput {
  accountId: number
  data: {
    transactionType?: string
    responsible?: string
    value?: string
    dueDate?: string
    provider?: string
    accountType?: AccountType
    status?: AccountStatus
    paymentDate?: string | null
    paymentAccount?: string | null
    interest?: string | null
    fine?: string | null
    discount?: string | null
    amountPaid?: string | null
    description?: string | null
    paymentMethod?: string | null
    referenceNumber?: string | null
    category?: string | null
    costCenter?: string | null
    installments?: string | null
  }
  userId: string
}

export class UpdateAccountUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: UpdateAccountUseCaseInput): Promise<Account> {
    return this.uow.transaction(async (ctx) => {
      const existing = await this.accountRepository.txFindById(ctx, input.accountId)
      if (!existing) {
        throw new AccountNotFoundError(input.accountId)
      }

      const updateData: Record<string, unknown> = { ...input.data }
      if (input.data.dueDate) {
        updateData.dueDate = new Date(input.data.dueDate)
      }
      if (input.data.paymentDate !== undefined) {
        updateData.paymentDate = input.data.paymentDate ? new Date(input.data.paymentDate) : null
      }

      const updated = await this.accountRepository.txUpdate(ctx, input.accountId, updateData)
      if (!updated) {
        throw new AccountNotFoundError(input.accountId)
      }

      await this.eventBus.publish(
        createAccountUpdatedEvent({
          accountId: updated.id,
          changes: input.data,
          userId: input.userId,
        })
      )

      return updated
    })
  }
}
