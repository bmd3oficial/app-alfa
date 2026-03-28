import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { PermissionGroup, PermissionGroupWithPermissions } from './permission-group.entity'

export interface CreatePermissionGroupInput {
  name: string
  description?: string | null
  active?: boolean
}

export interface UpdatePermissionGroupInput {
  name?: string
  description?: string | null
  active?: boolean
}

export interface PermissionGroupRepository {
  findById(id: number): Promise<PermissionGroup | null>
  findByIdWithPermissions(id: number): Promise<PermissionGroupWithPermissions | null>
  findByName(name: string): Promise<PermissionGroup | null>
  findAll(options?: {
    limit?: number
    offset?: number
    activeOnly?: boolean
  }): Promise<PermissionGroup[]>
  create(input: CreatePermissionGroupInput): Promise<PermissionGroup>
  update(id: number, input: UpdatePermissionGroupInput): Promise<PermissionGroup | null>
  delete(id: number): Promise<boolean>

  getPermissionIds(groupId: number): Promise<number[]>
  // NOTE: setPermissions() removed - use txSetPermissions() within a transaction
  addPermissions(groupId: number, permissionIds: number[]): Promise<void>
  removePermissions(groupId: number, permissionIds: number[]): Promise<void>

  txFindById(ctx: TransactionContext, id: number): Promise<PermissionGroup | null>
  txFindByIds(ctx: TransactionContext, ids: number[]): Promise<PermissionGroup[]>
  txFindByIdWithPermissions(
    ctx: TransactionContext,
    id: number
  ): Promise<PermissionGroupWithPermissions | null>
  txFindByName(ctx: TransactionContext, name: string): Promise<PermissionGroup | null>
  txCreate(ctx: TransactionContext, input: CreatePermissionGroupInput): Promise<PermissionGroup>
  txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdatePermissionGroupInput
  ): Promise<PermissionGroup | null>
  txDelete(ctx: TransactionContext, id: number): Promise<boolean>
  txSetPermissions(ctx: TransactionContext, groupId: number, permissionIds: number[]): Promise<void>

  // Get group IDs that contain a specific permission
  getGroupIdsByPermissionId(permissionId: number): Promise<number[]>
  txGetGroupIdsByPermissionId(ctx: TransactionContext, permissionId: number): Promise<number[]>
}
