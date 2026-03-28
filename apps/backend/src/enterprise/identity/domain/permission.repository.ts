import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { Permission } from './permission-group.entity'

export interface CreatePermissionInput {
  code: string
  name: string
  description?: string | null
  module: string
}

export interface UpdatePermissionInput {
  code?: string
  name?: string
  description?: string | null
  module?: string
}

export interface PermissionRepository {
  // Read operations
  findById(id: number): Promise<Permission | null>
  findByCode(code: string): Promise<Permission | null>
  findAll(options?: { module?: string }): Promise<Permission[]>
  findByIds(ids: number[]): Promise<Permission[]>
  findByCodes(codes: string[]): Promise<Permission[]>

  // Write operations
  create(input: CreatePermissionInput): Promise<Permission>
  update(id: number, input: UpdatePermissionInput): Promise<Permission | null>
  delete(id: number): Promise<boolean>

  // Transactional read operations
  txFindById(ctx: TransactionContext, id: number): Promise<Permission | null>
  txFindByIds(ctx: TransactionContext, ids: number[]): Promise<Permission[]>
  txFindByCode(ctx: TransactionContext, code: string): Promise<Permission | null>

  // Transactional write operations
  txCreate(ctx: TransactionContext, input: CreatePermissionInput): Promise<Permission>
  txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdatePermissionInput
  ): Promise<Permission | null>
  txDelete(ctx: TransactionContext, id: number): Promise<boolean>
}
