import type { Account, AccountType } from '@/enterprise/finance/domain/account.entity'
import type { AccountRepository } from '@/enterprise/finance/domain/account.repository'
import { createAccountCreatedEvent } from '@/enterprise/finance/domain/events/account.events'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

export interface CreateAccountUseCaseInput {
  transactionType: string
  responsible: string
  value: string
  dueDate: string
  provider: string
  accountType: AccountType
  status?: string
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
  userId: string
}

export class CreateAccountUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: CreateAccountUseCaseInput): Promise<Account> {
    return this.uow.transaction(async (ctx) => {
      const account = await this.accountRepository.txCreate(ctx, {
        transactionType: input.transactionType,
        responsible: input.responsible,
        value: input.value,
        dueDate: new Date(input.dueDate),
        provider: input.provider,
        accountType: input.accountType,
        status: (input.status as Account['status']) ?? 'Pendente',
        paymentDate: input.paymentDate ? new Date(input.paymentDate) : null,
        paymentAccount: input.paymentAccount ?? null,
        interest: input.interest ?? '0',
        fine: input.fine ?? '0',
        discount: input.discount ?? '0',
        amountPaid: input.amountPaid ?? null,
        description: input.description ?? null,
        paymentMethod: input.paymentMethod ?? null,
        referenceNumber: input.referenceNumber ?? null,
        category: input.category ?? null,
        costCenter: input.costCenter ?? null,
        installments: input.installments ?? null,
        userId: input.userId,
      })

      await this.eventBus.publish(
        createAccountCreatedEvent({
          accountId: account.id,
          accountType: account.accountType,
          value: account.value,
          provider: account.provider,
          userId: account.userId,
        })
      )

      return account
    })
  }
}
