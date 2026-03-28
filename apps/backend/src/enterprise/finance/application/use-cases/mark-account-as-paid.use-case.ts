import type { Account } from '@/enterprise/finance/domain/account.entity'
import type { AccountRepository } from '@/enterprise/finance/domain/account.repository'
import { AccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'
import { createAccountMarkedAsPaidEvent } from '@/enterprise/finance/domain/events/account.events'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

export interface MarkAccountAsPaidInput {
  accountId: number
  userId: string
}

export class MarkAccountAsPaidUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: MarkAccountAsPaidInput): Promise<Account> {
    return this.uow.transaction(async (ctx) => {
      const existing = await this.accountRepository.txFindById(ctx, input.accountId)
      if (!existing) {
        throw new AccountNotFoundError(input.accountId)
      }

      const updated = await this.accountRepository.txMarkAsPaid(ctx, input.accountId)
      if (!updated) {
        throw new AccountNotFoundError(input.accountId)
      }

      await this.eventBus.publish(
        createAccountMarkedAsPaidEvent({
          accountId: updated.id,
          paidAt: updated.paidAt?.toISOString() ?? new Date().toISOString(),
          userId: input.userId,
        })
      )

      return updated
    })
  }
}
