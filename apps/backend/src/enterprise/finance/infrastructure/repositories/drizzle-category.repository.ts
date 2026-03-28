import { eq } from 'drizzle-orm'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { accountCategories } from '@/shared/infra/database/schema/finance'
import type { AccountCategory } from '../../domain/account.entity'
import type {
  CategoryRepository,
  CreateCategoryInput,
  UpdateCategoryInput,
} from '../../domain/account.repository'

export class DrizzleCategoryRepository implements CategoryRepository {
  constructor(private readonly db: Database) {}

  async findById(id: number): Promise<AccountCategory | null> {
    const result = await this.db
      .select()
      .from(accountCategories)
      .where(eq(accountCategories.id, id))
      .limit(1)

    return (result[0] as AccountCategory | undefined) ?? null
  }

  async findAll(options?: {
    activeOnly?: boolean
    skip?: number
    limit?: number
  }): Promise<AccountCategory[]> {
    let query = this.db.select().from(accountCategories)

    if (options?.activeOnly) {
      query = query.where(eq(accountCategories.isActive, true)) as typeof query
    }

    const limit = options?.limit ?? 100
    const offset = options?.skip ?? 0

    return query.limit(limit).offset(offset).orderBy(accountCategories.name) as Promise<
      AccountCategory[]
    >
  }

  async create(input: CreateCategoryInput): Promise<AccountCategory> {
    const result = await this.db
      .insert(accountCategories)
      .values({
        name: input.name,
        description: input.description ?? null,
        isActive: input.isActive ?? true,
        color: input.color ?? null,
      })
      .returning()

    const category = result[0]
    if (!category) {
      throw new EntityCreationFailedError(
        'AccountCategory',
        'database insert did not return created record'
      )
    }
    return category as AccountCategory
  }

  async update(id: number, input: UpdateCategoryInput): Promise<AccountCategory | null> {
    const result = await this.db
      .update(accountCategories)
      .set(input)
      .where(eq(accountCategories.id, id))
      .returning()

    return (result[0] as AccountCategory | undefined) ?? null
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db
      .delete(accountCategories)
      .where(eq(accountCategories.id, id))
      .returning()

    return result.length > 0
  }
}
