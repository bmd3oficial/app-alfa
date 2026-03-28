import { eq, inArray } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { permissions } from '@/shared/infra/database/schema/permissions'
import type {
  CreatePermissionInput,
  PermissionRepository,
  UpdatePermissionInput,
} from '../../domain/permission.repository'
import type { Permission } from '../../domain/permission-group.entity'

export class DrizzlePermissionRepository implements PermissionRepository {
  constructor(private readonly db: Database) {}

  async findById(id: number): Promise<Permission | null> {
    const result = await this.db.select().from(permissions).where(eq(permissions.id, id)).limit(1)

    return result[0] ?? null
  }

  async findByCode(code: string): Promise<Permission | null> {
    const result = await this.db
      .select()
      .from(permissions)
      .where(eq(permissions.code, code))
      .limit(1)

    return result[0] ?? null
  }

  async findAll(options?: { module?: string }): Promise<Permission[]> {
    let query = this.db.select().from(permissions).$dynamic()

    if (options?.module) {
      query = query.where(eq(permissions.module, options.module))
    }

    return query
  }

  async findByIds(ids: number[]): Promise<Permission[]> {
    if (ids.length === 0) return []

    return this.db.select().from(permissions).where(inArray(permissions.id, ids))
  }

  async findByCodes(codes: string[]): Promise<Permission[]> {
    if (codes.length === 0) return []

    return this.db.select().from(permissions).where(inArray(permissions.code, codes))
  }

  async txFindById(ctx: TransactionContext, id: number): Promise<Permission | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.select().from(permissions).where(eq(permissions.id, id)).limit(1)
    return result[0] ?? null
  }

  async txFindByIds(ctx: TransactionContext, ids: number[]): Promise<Permission[]> {
    if (ids.length === 0) return []
    const tx = unwrapTransactionContext(ctx)
    return tx.select().from(permissions).where(inArray(permissions.id, ids))
  }

  async txFindByCode(ctx: TransactionContext, code: string): Promise<Permission | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.select().from(permissions).where(eq(permissions.code, code)).limit(1)
    return result[0] ?? null
  }

  // Write operations
  async create(input: CreatePermissionInput): Promise<Permission> {
    const result = await this.db
      .insert(permissions)
      .values({
        code: input.code,
        name: input.name,
        description: input.description ?? null,
        module: input.module,
      })
      .returning()

    const permission = result[0]
    if (!permission) {
      throw new EntityCreationFailedError(
        'Permission',
        'database insert did not return created record'
      )
    }
    return permission
  }

  async update(id: number, input: UpdatePermissionInput): Promise<Permission | null> {
    const result = await this.db
      .update(permissions)
      .set(input)
      .where(eq(permissions.id, id))
      .returning()
    return result[0] ?? null
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.delete(permissions).where(eq(permissions.id, id)).returning()
    return result.length > 0
  }

  // Transactional write operations
  async txCreate(ctx: TransactionContext, input: CreatePermissionInput): Promise<Permission> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .insert(permissions)
      .values({
        code: input.code,
        name: input.name,
        description: input.description ?? null,
        module: input.module,
      })
      .returning()

    const permission = result[0]
    if (!permission) {
      throw new EntityCreationFailedError(
        'Permission',
        'database insert did not return created record'
      )
    }
    return permission
  }

  async txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdatePermissionInput
  ): Promise<Permission | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.update(permissions).set(input).where(eq(permissions.id, id)).returning()
    return result[0] ?? null
  }

  async txDelete(ctx: TransactionContext, id: number): Promise<boolean> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.delete(permissions).where(eq(permissions.id, id)).returning()
    return result.length > 0
  }
}
