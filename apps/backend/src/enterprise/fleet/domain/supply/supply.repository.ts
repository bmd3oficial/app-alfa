import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { CreateSupplyData, Supply, UpdateSupplyData } from './supply.entity'

export interface SupplyFilters {
  status?: 'Ativo' | 'Inativo'
  search?: string
  includeDeleted?: boolean
  limit?: number
  offset?: number
}

export interface SupplyRepository {
  findById(id: number): Promise<Supply | null>
  findMany(filters?: SupplyFilters): Promise<Supply[]>
  create(data: CreateSupplyData): Promise<Supply>
  update(id: number, data: UpdateSupplyData): Promise<Supply>
  delete(id: number): Promise<void>

  txFindById(ctx: TransactionContext, id: number): Promise<Supply | null>
  txCreate(ctx: TransactionContext, data: CreateSupplyData): Promise<Supply>
  txUpdate(ctx: TransactionContext, id: number, data: UpdateSupplyData): Promise<Supply>
  txDelete(ctx: TransactionContext, id: number): Promise<void>
}
