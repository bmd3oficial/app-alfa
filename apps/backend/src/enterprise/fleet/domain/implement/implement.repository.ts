import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { CreateImplementData, Implement, UpdateImplementData } from './implement.entity'

export interface ImplementFilters {
  type?: string
  status?: 'Ativo' | 'Inativo'
  vehicleId?: string
  includeDeleted?: boolean
  limit?: number
  offset?: number
}

export interface ImplementWithExpiringDoc {
  implement: Implement
  documentType: 'ipva' | 'antt'
  expiresAt: Date
  daysUntilExpiration: number
}

export interface ImplementRepository {
  // Read operations
  findById(id: string): Promise<Implement | null>
  findByChassis(chassis: string): Promise<Implement | null>
  findByPlate(plate: string): Promise<Implement | null>
  findMany(filters?: ImplementFilters): Promise<Implement[]>
  findExpiringDocuments(daysUntilExpiration: number): Promise<ImplementWithExpiringDoc[]>

  // Write operations
  create(data: CreateImplementData): Promise<Implement>
  update(id: string, data: UpdateImplementData): Promise<Implement>
  delete(id: string): Promise<void>

  // Transactional variants (CRITICAL PATTERN)
  txFindById(ctx: TransactionContext, id: string): Promise<Implement | null>
  txFindByChassis(ctx: TransactionContext, chassis: string): Promise<Implement | null>
  txFindByPlate(ctx: TransactionContext, plate: string): Promise<Implement | null>
  txCreate(ctx: TransactionContext, data: CreateImplementData): Promise<Implement>
  txUpdate(ctx: TransactionContext, id: string, data: UpdateImplementData): Promise<Implement>
  txDelete(ctx: TransactionContext, id: string): Promise<void>
}
