import { and, eq, ilike, or } from 'drizzle-orm'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { bankAccounts } from '@/shared/infra/database/schema/finance'
import type { BankAccount } from '../../domain/account.entity'
import type {
  BankAccountRepository,
  CreateBankAccountInput,
  UpdateBankAccountInput,
} from '../../domain/account.repository'

export class DrizzleBankAccountRepository implements BankAccountRepository {
  constructor(private readonly db: Database) {}

  async findById(id: number): Promise<BankAccount | null> {
    const result = await this.db.select().from(bankAccounts).where(eq(bankAccounts.id, id)).limit(1)

    return (result[0] as BankAccount | undefined) ?? null
  }

  async findAll(options?: {
    activeOnly?: boolean
    search?: string
    skip?: number
    limit?: number
  }): Promise<BankAccount[]> {
    const conditions = []

    if (options?.activeOnly) {
      conditions.push(eq(bankAccounts.isActive, true))
    }

    if (options?.search) {
      const searchPattern = `%${options.search}%`
      conditions.push(
        or(
          ilike(bankAccounts.bankName, searchPattern),
          ilike(bankAccounts.accountNumber, searchPattern),
          ilike(bankAccounts.description, searchPattern)
        )!
      )
    }

    let query = this.db.select().from(bankAccounts)

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query
    }

    const limit = options?.limit ?? 100
    const offset = options?.skip ?? 0

    return query.limit(limit).offset(offset).orderBy(bankAccounts.bankName) as Promise<
      BankAccount[]
    >
  }

  async create(input: CreateBankAccountInput): Promise<BankAccount> {
    const result = await this.db
      .insert(bankAccounts)
      .values({
        bankName: input.bankName,
        bankImage: input.bankImage ?? null,
        accountNumber: input.accountNumber,
        agency: input.agency,
        accountType: input.accountType,
        description: input.description ?? null,
        isActive: input.isActive ?? true,
      })
      .returning()

    const account = result[0]
    if (!account) {
      throw new EntityCreationFailedError(
        'BankAccount',
        'database insert did not return created record'
      )
    }
    return account as BankAccount
  }

  async update(id: number, input: UpdateBankAccountInput): Promise<BankAccount | null> {
    const result = await this.db
      .update(bankAccounts)
      .set(input)
      .where(eq(bankAccounts.id, id))
      .returning()

    return (result[0] as BankAccount | undefined) ?? null
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.delete(bankAccounts).where(eq(bankAccounts.id, id)).returning()

    return result.length > 0
  }
}
