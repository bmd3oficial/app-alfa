import { and, eq, inArray } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import {
  permissionGroupPermissions,
  permissionGroups,
  permissions,
} from '@/shared/infra/database/schema/permissions'
import type {
  PermissionGroup,
  PermissionGroupWithPermissions,
} from '../../domain/permission-group.entity'
import type {
  CreatePermissionGroupInput,
  PermissionGroupRepository,
  UpdatePermissionGroupInput,
} from '../../domain/permission-group.repository'

export class DrizzlePermissionGroupRepository implements PermissionGroupRepository {
  constructor(private readonly db: Database) {}

  async findById(id: number): Promise<PermissionGroup | null> {
    const result = await this.db
      .select()
      .from(permissionGroups)
      .where(eq(permissionGroups.id, id))
      .limit(1)

    return result[0] ?? null
  }

  async findByIdWithPermissions(id: number): Promise<PermissionGroupWithPermissions | null> {
    const group = await this.findById(id)
    if (!group) return null

    const perms = await this.db
      .select({
        id: permissions.id,
        code: permissions.code,
        name: permissions.name,
        description: permissions.description,
        module: permissions.module,
        createdAt: permissions.createdAt,
      })
      .from(permissions)
      .innerJoin(
        permissionGroupPermissions,
        eq(permissions.id, permissionGroupPermissions.permissionId)
      )
      .where(eq(permissionGroupPermissions.permissionGroupId, id))

    return {
      ...group,
      permissions: perms,
    }
  }

  async findByName(name: string): Promise<PermissionGroup | null> {
    const result = await this.db
      .select()
      .from(permissionGroups)
      .where(eq(permissionGroups.name, name))
      .limit(1)

    return result[0] ?? null
  }

  async findAll(options?: {
    limit?: number
    offset?: number
    activeOnly?: boolean
  }): Promise<PermissionGroup[]> {
    let query = this.db.select().from(permissionGroups).$dynamic()

    if (options?.activeOnly) {
      query = query.where(eq(permissionGroups.active, true))
    }

    if (options?.limit) {
      query = query.limit(options.limit)
    }

    if (options?.offset) {
      query = query.offset(options.offset)
    }

    return query
  }

  async create(input: CreatePermissionGroupInput): Promise<PermissionGroup> {
    const result = await this.db
      .insert(permissionGroups)
      .values({
        name: input.name,
        description: input.description ?? null,
        active: input.active ?? true,
      })
      .returning()

    const group = result[0]
    if (!group) {
      throw new EntityCreationFailedError(
        'PermissionGroup',
        'database insert did not return created record'
      )
    }
    return group
  }

  async update(id: number, input: UpdatePermissionGroupInput): Promise<PermissionGroup | null> {
    const updateData: Partial<typeof permissionGroups.$inferInsert> = {}

    if (input.name !== undefined) updateData.name = input.name
    if (input.description !== undefined) updateData.description = input.description
    if (input.active !== undefined) updateData.active = input.active

    const result = await this.db
      .update(permissionGroups)
      .set(updateData)
      .where(eq(permissionGroups.id, id))
      .returning()

    return result[0] ?? null
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db
      .delete(permissionGroups)
      .where(eq(permissionGroups.id, id))
      .returning()

    return result.length > 0
  }

  async getPermissionIds(groupId: number): Promise<number[]> {
    const result = await this.db
      .select({ permissionId: permissionGroupPermissions.permissionId })
      .from(permissionGroupPermissions)
      .where(eq(permissionGroupPermissions.permissionGroupId, groupId))

    return result.map((r) => r.permissionId)
  }

  // NOTE: setPermissions() removed - use txSetPermissions() within a transaction
  // to avoid race conditions between DELETE and INSERT operations.

  async addPermissions(groupId: number, permissionIds: number[]): Promise<void> {
    if (permissionIds.length === 0) return

    await this.db
      .insert(permissionGroupPermissions)
      .values(
        permissionIds.map((permissionId) => ({
          permissionGroupId: groupId,
          permissionId,
        }))
      )
      .onConflictDoNothing()
  }

  async removePermissions(groupId: number, permissionIds: number[]): Promise<void> {
    if (permissionIds.length === 0) return

    await this.db
      .delete(permissionGroupPermissions)
      .where(
        and(
          eq(permissionGroupPermissions.permissionGroupId, groupId),
          inArray(permissionGroupPermissions.permissionId, permissionIds)
        )
      )
  }

  async txFindById(ctx: TransactionContext, id: number): Promise<PermissionGroup | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .select()
      .from(permissionGroups)
      .where(eq(permissionGroups.id, id))
      .limit(1)

    return result[0] ?? null
  }

  async txFindByIds(ctx: TransactionContext, ids: number[]): Promise<PermissionGroup[]> {
    if (ids.length === 0) return []
    const tx = unwrapTransactionContext(ctx)
    return tx.select().from(permissionGroups).where(inArray(permissionGroups.id, ids))
  }

  async txFindByIdWithPermissions(
    ctx: TransactionContext,
    id: number
  ): Promise<PermissionGroupWithPermissions | null> {
    const tx = unwrapTransactionContext(ctx)

    const result = await tx
      .select()
      .from(permissionGroups)
      .where(eq(permissionGroups.id, id))
      .limit(1)

    const group = result[0]
    if (!group) return null

    const perms = await tx
      .select({
        id: permissions.id,
        code: permissions.code,
        name: permissions.name,
        description: permissions.description,
        module: permissions.module,
        createdAt: permissions.createdAt,
      })
      .from(permissions)
      .innerJoin(
        permissionGroupPermissions,
        eq(permissions.id, permissionGroupPermissions.permissionId)
      )
      .where(eq(permissionGroupPermissions.permissionGroupId, id))

    return {
      ...group,
      permissions: perms,
    }
  }

  async txFindByName(ctx: TransactionContext, name: string): Promise<PermissionGroup | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .select()
      .from(permissionGroups)
      .where(eq(permissionGroups.name, name))
      .limit(1)

    return result[0] ?? null
  }

  async txCreate(
    ctx: TransactionContext,
    input: CreatePermissionGroupInput
  ): Promise<PermissionGroup> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .insert(permissionGroups)
      .values({
        name: input.name,
        description: input.description ?? null,
        active: input.active ?? true,
      })
      .returning()

    const group = result[0]
    if (!group) {
      throw new EntityCreationFailedError(
        'PermissionGroup',
        'database insert did not return created record'
      )
    }
    return group
  }

  async txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdatePermissionGroupInput
  ): Promise<PermissionGroup | null> {
    const tx = unwrapTransactionContext(ctx)
    const updateData: Partial<typeof permissionGroups.$inferInsert> = {}

    if (input.name !== undefined) updateData.name = input.name
    if (input.description !== undefined) updateData.description = input.description
    if (input.active !== undefined) updateData.active = input.active

    const result = await tx
      .update(permissionGroups)
      .set(updateData)
      .where(eq(permissionGroups.id, id))
      .returning()

    return result[0] ?? null
  }

  async txDelete(ctx: TransactionContext, id: number): Promise<boolean> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.delete(permissionGroups).where(eq(permissionGroups.id, id)).returning()

    return result.length > 0
  }

  async txSetPermissions(
    ctx: TransactionContext,
    groupId: number,
    permissionIds: number[]
  ): Promise<void> {
    const tx = unwrapTransactionContext(ctx)

    await tx
      .delete(permissionGroupPermissions)
      .where(eq(permissionGroupPermissions.permissionGroupId, groupId))

    if (permissionIds.length > 0) {
      await tx.insert(permissionGroupPermissions).values(
        permissionIds.map((permissionId) => ({
          permissionGroupId: groupId,
          permissionId,
        }))
      )
    }
  }

  async getGroupIdsByPermissionId(permissionId: number): Promise<number[]> {
    const result = await this.db
      .select({ groupId: permissionGroupPermissions.permissionGroupId })
      .from(permissionGroupPermissions)
      .where(eq(permissionGroupPermissions.permissionId, permissionId))

    return result.map((r) => r.groupId)
  }

  async txGetGroupIdsByPermissionId(
    ctx: TransactionContext,
    permissionId: number
  ): Promise<number[]> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .select({ groupId: permissionGroupPermissions.permissionGroupId })
      .from(permissionGroupPermissions)
      .where(eq(permissionGroupPermissions.permissionId, permissionId))

    return result.map((r) => r.groupId)
  }
}
