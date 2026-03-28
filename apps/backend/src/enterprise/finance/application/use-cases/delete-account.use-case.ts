import type { AccountRepository } from '@/enterprise/finance/domain/account.repository'
import { AccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'
import { createAccountDeletedEvent } from '@/enterprise/finance/domain/events/account.events'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

export interface DeleteAccountUseCaseInput {
  accountId: number
  userId: string
}

export class DeleteAccountUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: DeleteAccountUseCaseInput) {
    return this.uow.transaction(async (ctx) => {
      const existing = await this.accountRepository.txFindById(ctx, input.accountId)
      if (!existing) {
        throw new AccountNotFoundError(input.accountId)
      }

      const deleted = await this.accountRepository.txDelete(ctx, input.accountId)

      if (deleted) {
        await this.eventBus.publish(
          createAccountDeletedEvent({
            accountId: input.accountId,
            userId: input.userId,
          })
        )
      }

      return { deleted, accountId: input.accountId }
    })
  }
}
