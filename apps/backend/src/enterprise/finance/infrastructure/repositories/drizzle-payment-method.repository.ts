import { eq } from 'drizzle-orm'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { paymentMethods } from '@/shared/infra/database/schema/finance'
import type { PaymentMethod } from '../../domain/account.entity'
import type {
  CreatePaymentMethodInput,
  PaymentMethodRepository,
  UpdatePaymentMethodInput,
} from '../../domain/account.repository'

export class DrizzlePaymentMethodRepository implements PaymentMethodRepository {
  constructor(private readonly db: Database) {}

  async findById(id: number): Promise<PaymentMethod | null> {
    const result = await this.db
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.id, id))
      .limit(1)

    return (result[0] as PaymentMethod | undefined) ?? null
  }

  async findAll(options?: {
    activeOnly?: boolean
    skip?: number
    limit?: number
  }): Promise<PaymentMethod[]> {
    let query = this.db.select().from(paymentMethods)

    if (options?.activeOnly) {
      query = query.where(eq(paymentMethods.isActive, true)) as typeof query
    }

    const limit = options?.limit ?? 100
    const offset = options?.skip ?? 0

    return query.limit(limit).offset(offset).orderBy(paymentMethods.name) as Promise<
      PaymentMethod[]
    >
  }

  async create(input: CreatePaymentMethodInput): Promise<PaymentMethod> {
    const result = await this.db
      .insert(paymentMethods)
      .values({
        name: input.name,
        description: input.description ?? null,
        isActive: input.isActive ?? true,
      })
      .returning()

    const method = result[0]
    if (!method) {
      throw new EntityCreationFailedError(
        'PaymentMethod',
        'database insert did not return created record'
      )
    }
    return method as PaymentMethod
  }

  async update(id: number, input: UpdatePaymentMethodInput): Promise<PaymentMethod | null> {
    const result = await this.db
      .update(paymentMethods)
      .set(input)
      .where(eq(paymentMethods.id, id))
      .returning()

    return (result[0] as PaymentMethod | undefined) ?? null
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.delete(paymentMethods).where(eq(paymentMethods.id, id)).returning()

    return result.length > 0
  }
}
