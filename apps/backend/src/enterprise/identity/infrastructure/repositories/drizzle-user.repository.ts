import { and, eq, inArray } from 'drizzle-orm'
import type { PermissionGroup } from '@/enterprise/identity/domain/permission-group.entity'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { users } from '@/shared/infra/database/schema/auth'
import {
  permissionGroupPermissions,
  permissionGroups,
  permissions,
  userPermissionGroups,
} from '@/shared/infra/database/schema/permissions'
import { UserEmailAlreadyExistsError } from '../../domain/errors/user.errors'
import type {
  CreateUserInput,
  UpdateUserInput,
  User,
  UserRepository,
  UserWithPermissions,
} from '../../domain/user.repository'
import { UserPermissionsMapper } from '../mappers/user-permissions.mapper'

export class DrizzleUserRepository implements UserRepository {
  private readonly permissionsMapper = new UserPermissionsMapper()

  constructor(private readonly db: Database) {}

  async findById(id: string): Promise<User | null> {
    const result = await this.db.select().from(users).where(eq(users.id, id)).limit(1)

    return result[0] ?? null
  }

  async findByEmail(email: string): Promise<User | null> {
    const result = await this.db.select().from(users).where(eq(users.email, email)).limit(1)

    return result[0] ?? null
  }

  async findAll(options?: { limit?: number; offset?: number }): Promise<User[]> {
    const query = this.db.select().from(users)

    if (options?.limit) {
      query.limit(options.limit)
    }

    if (options?.offset) {
      query.offset(options.offset)
    }

    return query
  }

  async create(input: CreateUserInput): Promise<User> {
    const result = await this.db
      .insert(users)
      .values({
        id: input.id ?? crypto.randomUUID(),
        name: input.name,
        email: input.email,
        emailVerified: input.emailVerified ?? false,
        image: input.image ?? null,
      })
      .returning()

    const user = result[0]
    if (!user) {
      throw new EntityCreationFailedError('User', 'database insert did not return created record')
    }
    return user
  }

  async update(id: string, input: UpdateUserInput): Promise<User | null> {
    try {
      const result = await this.db.update(users).set(input).where(eq(users.id, id)).returning()
      return result[0] ?? null
    } catch (error: unknown) {
      if (isUniqueViolation(error, 'users_email_unique')) {
        throw new UserEmailAlreadyExistsError(input.email ?? '')
      }
      throw error
    }
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.db.delete(users).where(eq(users.id, id)).returning()

    return result.length > 0
  }

  // Batch operations (non-transactional)
  async findByIds(ids: string[]): Promise<User[]> {
    if (ids.length === 0) return []
    return this.db.select().from(users).where(inArray(users.id, ids))
  }

  async deleteByIds(ids: string[]): Promise<number> {
    if (ids.length === 0) return 0
    const result = await this.db.delete(users).where(inArray(users.id, ids)).returning()
    return result.length
  }

  async txFindById(ctx: TransactionContext, id: string): Promise<User | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.select().from(users).where(eq(users.id, id)).limit(1)
    return result[0] ?? null
  }

  async txFindByEmail(ctx: TransactionContext, email: string): Promise<User | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.select().from(users).where(eq(users.email, email)).limit(1)
    return result[0] ?? null
  }

  async txCreate(ctx: TransactionContext, input: CreateUserInput): Promise<User> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .insert(users)
      .values({
        id: input.id ?? crypto.randomUUID(),
        name: input.name,
        email: input.email,
        emailVerified: input.emailVerified ?? false,
        image: input.image ?? null,
      })
      .returning()

    const user = result[0]
    if (!user) {
      throw new EntityCreationFailedError('User', 'database insert did not return created record')
    }
    return user
  }

  async txUpdate(
    ctx: TransactionContext,
    id: string,
    input: UpdateUserInput
  ): Promise<User | null> {
    const tx = unwrapTransactionContext(ctx)
    try {
      const result = await tx.update(users).set(input).where(eq(users.id, id)).returning()
      return result[0] ?? null
    } catch (error: unknown) {
      if (isUniqueViolation(error, 'users_email_unique')) {
        throw new UserEmailAlreadyExistsError(input.email ?? '')
      }
      throw error
    }
  }

  async txDelete(ctx: TransactionContext, id: string): Promise<boolean> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.delete(users).where(eq(users.id, id)).returning()
    return result.length > 0
  }

  async txFindByIds(ctx: TransactionContext, ids: string[]): Promise<User[]> {
    if (ids.length === 0) return []
    const tx = unwrapTransactionContext(ctx)
    return tx.select().from(users).where(inArray(users.id, ids))
  }

  async txDeleteByIds(ctx: TransactionContext, ids: string[]): Promise<number> {
    if (ids.length === 0) return 0
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.delete(users).where(inArray(users.id, ids)).returning()
    return result.length
  }

  async getUserGroups(userId: string): Promise<PermissionGroup[]> {
    const result = await this.db
      .select({
        id: permissionGroups.id,
        name: permissionGroups.name,
        description: permissionGroups.description,
        active: permissionGroups.active,
        createdAt: permissionGroups.createdAt,
        updatedAt: permissionGroups.updatedAt,
      })
      .from(userPermissionGroups)
      .innerJoin(permissionGroups, eq(userPermissionGroups.permissionGroupId, permissionGroups.id))
      .where(eq(userPermissionGroups.userId, userId))

    return result
  }

  async setUserGroups(userId: string, groupIds: number[]): Promise<void> {
    // Delete all existing associations
    await this.db.delete(userPermissionGroups).where(eq(userPermissionGroups.userId, userId))

    // Add new associations
    if (groupIds.length > 0) {
      await this.db.insert(userPermissionGroups).values(
        groupIds.map((groupId) => ({
          userId,
          permissionGroupId: groupId,
        }))
      )
    }
  }

  async addUserToGroup(userId: string, groupId: number): Promise<void> {
    // Use onConflictDoNothing to avoid errors if association already exists
    await this.db
      .insert(userPermissionGroups)
      .values({
        userId,
        permissionGroupId: groupId,
      })
      .onConflictDoNothing()
  }

  async removeUserFromGroup(userId: string, groupId: number): Promise<boolean> {
    const result = await this.db
      .delete(userPermissionGroups)
      .where(
        and(
          eq(userPermissionGroups.userId, userId),
          eq(userPermissionGroups.permissionGroupId, groupId)
        )
      )
      .returning()

    return result.length > 0
  }

  async txGetUserGroups(ctx: TransactionContext, userId: string): Promise<PermissionGroup[]> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .select({
        id: permissionGroups.id,
        name: permissionGroups.name,
        description: permissionGroups.description,
        active: permissionGroups.active,
        createdAt: permissionGroups.createdAt,
        updatedAt: permissionGroups.updatedAt,
      })
      .from(userPermissionGroups)
      .innerJoin(permissionGroups, eq(userPermissionGroups.permissionGroupId, permissionGroups.id))
      .where(eq(userPermissionGroups.userId, userId))

    return result
  }

  async txSetUserGroups(
    ctx: TransactionContext,
    userId: string,
    groupIds: number[]
  ): Promise<void> {
    const tx = unwrapTransactionContext(ctx)

    // Delete all existing associations
    await tx.delete(userPermissionGroups).where(eq(userPermissionGroups.userId, userId))

    // Add new associations
    if (groupIds.length > 0) {
      await tx.insert(userPermissionGroups).values(
        groupIds.map((groupId) => ({
          userId,
          permissionGroupId: groupId,
        }))
      )
    }
  }

  async txRemoveUserFromGroup(
    ctx: TransactionContext,
    userId: string,
    groupId: number
  ): Promise<boolean> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .delete(userPermissionGroups)
      .where(
        and(
          eq(userPermissionGroups.userId, userId),
          eq(userPermissionGroups.permissionGroupId, groupId)
        )
      )
      .returning()

    return result.length > 0
  }

  async findByIdWithPermissions(id: string): Promise<UserWithPermissions | null> {
    // Single query: LEFT JOIN from users to permissions in one round-trip
    const rows = await this.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        emailVerified: users.emailVerified,
        image: users.image,
        contato: users.contato,
        status: users.status,
        role: users.role,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
        groupId: permissionGroups.id,
        groupName: permissionGroups.name,
        permissionCode: permissions.code,
        permissionName: permissions.name,
        permissionModule: permissions.module,
      })
      .from(users)
      .leftJoin(userPermissionGroups, eq(users.id, userPermissionGroups.userId))
      .leftJoin(permissionGroups, eq(userPermissionGroups.permissionGroupId, permissionGroups.id))
      .leftJoin(
        permissionGroupPermissions,
        eq(permissionGroups.id, permissionGroupPermissions.permissionGroupId)
      )
      .leftJoin(permissions, eq(permissionGroupPermissions.permissionId, permissions.id))
      .where(eq(users.id, id))

    const first = rows[0]
    if (!first) {
      return null
    }
    const userData = {
      id: first.id,
      name: first.name,
      email: first.email,
      emailVerified: first.emailVerified,
      image: first.image,
      contato: first.contato,
      status: first.status,
      role: first.role,
      createdAt: first.createdAt,
      updatedAt: first.updatedAt,
    }

    // Extract group/permission rows (filter out null groupIds from LEFT JOIN)
    const groupRows = rows
      .filter((row) => row.groupId !== null)
      .map((row) => ({
        groupId: row.groupId as number,
        groupName: row.groupName as string,
        permissionCode: row.permissionCode,
        permissionName: row.permissionName,
        permissionModule: row.permissionModule,
      }))

    return this.permissionsMapper.mapToUserWithPermissions(userData, groupRows)
  }

  async getUserIdsByGroupId(groupId: number): Promise<string[]> {
    const result = await this.db
      .select({ userId: userPermissionGroups.userId })
      .from(userPermissionGroups)
      .where(eq(userPermissionGroups.permissionGroupId, groupId))

    return result.map((r) => r.userId)
  }

  async txGetUserIdsByGroupId(ctx: TransactionContext, groupId: number): Promise<string[]> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .select({ userId: userPermissionGroups.userId })
      .from(userPermissionGroups)
      .where(eq(userPermissionGroups.permissionGroupId, groupId))

    return result.map((r) => r.userId)
  }

  async getUserIdsByGroupIds(groupIds: number[]): Promise<string[]> {
    if (groupIds.length === 0) return []
    const result = await this.db
      .selectDistinct({ userId: userPermissionGroups.userId })
      .from(userPermissionGroups)
      .where(inArray(userPermissionGroups.permissionGroupId, groupIds))

    return result.map((r) => r.userId)
  }

  async txGetUserIdsByGroupIds(ctx: TransactionContext, groupIds: number[]): Promise<string[]> {
    if (groupIds.length === 0) return []
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .selectDistinct({ userId: userPermissionGroups.userId })
      .from(userPermissionGroups)
      .where(inArray(userPermissionGroups.permissionGroupId, groupIds))

    return result.map((r) => r.userId)
  }
}

/**
 * Checks if a database error is a PostgreSQL unique_violation (code 23505).
 * Optionally matches against a specific constraint name.
 */
function isUniqueViolation(error: unknown, constraintName?: string): boolean {
  if (typeof error !== 'object' || error === null) return false

  const pgError = error as { code?: string; constraint_name?: string; constraint?: string }

  if (pgError.code !== '23505') return false
  if (!constraintName) return true

  return pgError.constraint_name === constraintName || pgError.constraint === constraintName
}
