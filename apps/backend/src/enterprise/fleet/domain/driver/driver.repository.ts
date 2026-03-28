import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { CreateDriverData, Driver, UpdateDriverData } from './driver.entity'
import type { CNHCategory } from './value-objects/cnh-category.vo'
import type { CNHStatus } from './value-objects/cnh-status.vo'

export interface DriverFilters {
  cnhCategory?: CNHCategory
  cnhStatus?: CNHStatus
  status?: 'Ativo' | 'Inativo'
  includeDeleted?: boolean
  limit?: number
  offset?: number
}

export interface DriverWithExpiringCnh {
  driver: Driver
  cnhValidUntil: Date
  daysUntilExpiration: number
}

export interface DriverRepository {
  findById(id: string): Promise<Driver | null>
  findByCpf(cpf: string): Promise<Driver | null>
  findByCnh(cnh: string): Promise<Driver | null>
  findMany(filters?: DriverFilters): Promise<Driver[]>
  create(data: CreateDriverData): Promise<Driver>
  update(id: string, data: UpdateDriverData): Promise<Driver>
  delete(id: string): Promise<void>

  findExpiringCnh(daysUntilExpiration: number): Promise<DriverWithExpiringCnh[]>

  txFindById(ctx: TransactionContext, id: string): Promise<Driver | null>
  txFindByCpf(ctx: TransactionContext, cpf: string): Promise<Driver | null>
  txFindByCnh(ctx: TransactionContext, cnh: string): Promise<Driver | null>
  txCreate(ctx: TransactionContext, data: CreateDriverData): Promise<Driver>
  txUpdate(ctx: TransactionContext, id: string, data: UpdateDriverData): Promise<Driver>
  txDelete(ctx: TransactionContext, id: string): Promise<void>
}
