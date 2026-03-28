import { and, eq, gte, ilike, inArray, lt, lte, or } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { accountAttachments, accounts } from '@/shared/infra/database/schema/finance'
import type {
  Account,
  AccountAttachment,
  AccountStatus,
  AccountType,
} from '../../domain/account.entity'
import type {
  AccountRepository,
  CreateAccountInput,
  CreateAttachmentInput,
  ListAccountsFilters,
  UpdateAccountInput,
} from '../../domain/account.repository'

export class DrizzleAccountRepository implements AccountRepository {
  constructor(private readonly db: Database) {}

  async findById(id: number): Promise<Account | null> {
    const result = await this.db.select().from(accounts).where(eq(accounts.id, id)).limit(1)
    return (result[0] as Account | undefined) ?? null
  }

  async findAll(filters: ListAccountsFilters): Promise<Account[]> {
    const conditions = this.buildFilterConditions(filters)

    let query = this.db.select().from(accounts)

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query
    }

    const limit = filters.limit ?? 100
    const offset = filters.skip ?? 0

    return query.limit(limit).offset(offset).orderBy(accounts.dueDate) as Promise<Account[]>
  }

  async findOverdue(accountType?: AccountType): Promise<Account[]> {
    const now = new Date()
    const conditions = [eq(accounts.status, 'Pendente'), lt(accounts.dueDate, now)]

    if (accountType) {
      conditions.push(eq(accounts.accountType, accountType))
    }

    return this.db
      .select()
      .from(accounts)
      .where(and(...conditions))
      .orderBy(accounts.dueDate) as Promise<Account[]>
  }

  async findByStatus(status: AccountStatus, accountType?: AccountType): Promise<Account[]> {
    const conditions = [eq(accounts.status, status)]

    if (accountType) {
      conditions.push(eq(accounts.accountType, accountType))
    }

    return this.db
      .select()
      .from(accounts)
      .where(and(...conditions))
      .orderBy(accounts.dueDate) as Promise<Account[]>
  }

  async create(input: CreateAccountInput): Promise<Account> {
    const result = await this.db
      .insert(accounts)
      .values({
        transactionType: input.transactionType,
        responsible: input.responsible,
        value: input.value,
        dueDate: input.dueDate,
        provider: input.provider,
        accountType: input.accountType,
        status: input.status ?? 'Pendente',
        paymentDate: input.paymentDate ?? null,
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
      .returning()

    const account = result[0]
    if (!account) {
      throw new EntityCreationFailedError(
        'Account',
        'database insert did not return created record'
      )
    }
    return account as Account
  }

  async update(id: number, input: UpdateAccountInput): Promise<Account | null> {
    const result = await this.db.update(accounts).set(input).where(eq(accounts.id, id)).returning()

    return (result[0] as Account | undefined) ?? null
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.delete(accounts).where(eq(accounts.id, id)).returning()

    return result.length > 0
  }

  async markAsPaid(id: number): Promise<Account | null> {
    const now = new Date()
    const result = await this.db
      .update(accounts)
      .set({
        status: 'Pago',
        paidAt: now,
        paymentDate: now,
      })
      .where(eq(accounts.id, id))
      .returning()

    return (result[0] as Account | undefined) ?? null
  }

  async bulkMarkAsPaid(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0
    const now = new Date()
    const result = await this.db
      .update(accounts)
      .set({
        status: 'Pago',
        paidAt: now,
        paymentDate: now,
      })
      .where(inArray(accounts.id, ids))
      .returning()

    return result.length
  }

  async bulkDelete(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0
    const result = await this.db.delete(accounts).where(inArray(accounts.id, ids)).returning()

    return result.length
  }

  // Transaction variants
  async txFindById(ctx: TransactionContext, id: number): Promise<Account | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.select().from(accounts).where(eq(accounts.id, id)).limit(1)
    return (result[0] as Account | undefined) ?? null
  }

  async txCreate(ctx: TransactionContext, input: CreateAccountInput): Promise<Account> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .insert(accounts)
      .values({
        transactionType: input.transactionType,
        responsible: input.responsible,
        value: input.value,
        dueDate: input.dueDate,
        provider: input.provider,
        accountType: input.accountType,
        status: input.status ?? 'Pendente',
        paymentDate: input.paymentDate ?? null,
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
      .returning()

    const account = result[0]
    if (!account) {
      throw new EntityCreationFailedError(
        'Account',
        'database insert did not return created record'
      )
    }
    return account as Account
  }

  async txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdateAccountInput
  ): Promise<Account | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.update(accounts).set(input).where(eq(accounts.id, id)).returning()

    return (result[0] as Account | undefined) ?? null
  }

  async txDelete(ctx: TransactionContext, id: number): Promise<boolean> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.delete(accounts).where(eq(accounts.id, id)).returning()

    return result.length > 0
  }

  async txMarkAsPaid(ctx: TransactionContext, id: number): Promise<Account | null> {
    const tx = unwrapTransactionContext(ctx)
    const now = new Date()
    const result = await tx
      .update(accounts)
      .set({
        status: 'Pago',
        paidAt: now,
        paymentDate: now,
      })
      .where(eq(accounts.id, id))
      .returning()

    return (result[0] as Account | undefined) ?? null
  }

  // Attachments
  async findAttachmentById(id: number): Promise<AccountAttachment | null> {
    const result = await this.db
      .select()
      .from(accountAttachments)
      .where(eq(accountAttachments.id, id))
      .limit(1)

    return (result[0] as AccountAttachment | undefined) ?? null
  }

  async findAttachmentsByAccountId(accountId: number): Promise<AccountAttachment[]> {
    return this.db
      .select()
      .from(accountAttachments)
      .where(eq(accountAttachments.accountId, accountId))
      .orderBy(accountAttachments.uploadedAt) as Promise<AccountAttachment[]>
  }

  async createAttachment(input: CreateAttachmentInput): Promise<AccountAttachment> {
    const result = await this.db
      .insert(accountAttachments)
      .values({
        accountId: input.accountId,
        filename: input.filename,
        originalFilename: input.originalFilename,
        filePath: input.filePath,
        fileSize: input.fileSize,
        contentType: input.contentType,
      })
      .returning()

    const attachment = result[0]
    if (!attachment) {
      throw new EntityCreationFailedError(
        'AccountAttachment',
        'database insert did not return created record'
      )
    }
    return attachment as AccountAttachment
  }

  async deleteAttachment(id: number): Promise<boolean> {
    const result = await this.db
      .delete(accountAttachments)
      .where(eq(accountAttachments.id, id))
      .returning()

    return result.length > 0
  }

  // Private helpers
  private buildFilterConditions(filters: ListAccountsFilters) {
    const conditions = []

    if (filters.accountType) {
      conditions.push(eq(accounts.accountType, filters.accountType))
    }

    if (filters.status) {
      conditions.push(eq(accounts.status, filters.status))
    }

    if (filters.provider) {
      conditions.push(ilike(accounts.provider, `%${filters.provider}%`))
    }

    if (filters.paymentMethod) {
      conditions.push(eq(accounts.paymentMethod, filters.paymentMethod))
    }

    if (filters.costCenter) {
      conditions.push(eq(accounts.costCenter, filters.costCenter))
    }

    if (filters.startDate) {
      conditions.push(gte(accounts.dueDate, new Date(filters.startDate)))
    }

    if (filters.endDate) {
      conditions.push(lte(accounts.dueDate, new Date(filters.endDate)))
    }

    if (filters.search) {
      const searchPattern = `%${filters.search}%`
      conditions.push(
        or(
          ilike(accounts.transactionType, searchPattern),
          ilike(accounts.responsible, searchPattern),
          ilike(accounts.provider, searchPattern),
          ilike(accounts.description, searchPattern)
        )!
      )
    }

    return conditions
  }
}
