import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { PermissionGroup } from './permission-group.entity'

export interface User {
  id: string
  name: string
  email: string
  emailVerified: boolean
  image: string | null
  createdAt: Date
  updatedAt: Date
}

export interface ExtendedUser extends User {
  contato: string | null
  status: string | null
  role: string | null
}

export interface PermissionInfo {
  code: string
  name: string
  module: string
}

export interface PermissionGroupWithPermissions {
  id: number
  name: string
  permissions: PermissionInfo[]
}

export interface UserWithPermissions extends ExtendedUser {
  permissionGroups: PermissionGroupWithPermissions[]
  permissions: string[]
}

export interface CreateUserInput {
  id?: string
  name: string
  email: string
  emailVerified?: boolean
  image?: string | null
}

export interface UpdateUserInput {
  name?: string
  email?: string
  emailVerified?: boolean
  image?: string | null
}

export interface UserRepository {
  findById(id: string): Promise<User | null>
  findByEmail(email: string): Promise<User | null>
  findAll(options?: { limit?: number; offset?: number }): Promise<User[]>
  create(input: CreateUserInput): Promise<User>
  update(id: string, input: UpdateUserInput): Promise<User | null>
  delete(id: string): Promise<boolean>

  findByIds(ids: string[]): Promise<User[]>
  deleteByIds(ids: string[]): Promise<number>

  txFindById(ctx: TransactionContext, id: string): Promise<User | null>
  txFindByEmail(ctx: TransactionContext, email: string): Promise<User | null>
  txCreate(ctx: TransactionContext, input: CreateUserInput): Promise<User>
  txUpdate(ctx: TransactionContext, id: string, input: UpdateUserInput): Promise<User | null>
  txDelete(ctx: TransactionContext, id: string): Promise<boolean>
  txFindByIds(ctx: TransactionContext, ids: string[]): Promise<User[]>
  txDeleteByIds(ctx: TransactionContext, ids: string[]): Promise<number>

  getUserGroups(userId: string): Promise<PermissionGroup[]>
  setUserGroups(userId: string, groupIds: number[]): Promise<void>
  addUserToGroup(userId: string, groupId: number): Promise<void>
  removeUserFromGroup(userId: string, groupId: number): Promise<boolean>

  txGetUserGroups(ctx: TransactionContext, userId: string): Promise<PermissionGroup[]>
  txSetUserGroups(ctx: TransactionContext, userId: string, groupIds: number[]): Promise<void>
  txRemoveUserFromGroup(ctx: TransactionContext, userId: string, groupId: number): Promise<boolean>

  findByIdWithPermissions(id: string): Promise<UserWithPermissions | null>

  // Get user IDs belonging to a specific permission group
  getUserIdsByGroupId(groupId: number): Promise<string[]>
  txGetUserIdsByGroupId(ctx: TransactionContext, groupId: number): Promise<string[]>

  // Get user IDs belonging to any of the specified permission groups
  getUserIdsByGroupIds(groupIds: number[]): Promise<string[]>
  txGetUserIdsByGroupIds(ctx: TransactionContext, groupIds: number[]): Promise<string[]>
}
