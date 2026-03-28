import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { Operation, OperationStatus } from './operation.entity'

export interface CreateOperationInput {
  title: string
  description?: string | null
  plannedDate: Date
  driverId?: number | null
  vehicleId?: number | null
  clientId?: number | null
  contractId?: number | null
  route?: string | null
  origin?: string | null
  destination?: string | null
  notes?: string | null
}

export interface UpdateOperationInput {
  title?: string
  description?: string | null
  plannedDate?: Date
  driverId?: number | null
  vehicleId?: number | null
  clientId?: number | null
  contractId?: number | null
  route?: string | null
  origin?: string | null
  destination?: string | null
  notes?: string | null
}

export interface ListOperationsOptions {
  limit?: number
  offset?: number
  status?: OperationStatus
  search?: string
  driverId?: number
  vehicleId?: number
  clientId?: number
  contractId?: number
}

export interface OperationRepository {
  findById(id: number): Promise<Operation | null>
  findAll(options?: ListOperationsOptions): Promise<Operation[]>
  count(options?: Omit<ListOperationsOptions, 'limit' | 'offset'>): Promise<number>
  create(input: CreateOperationInput): Promise<Operation>
  update(id: number, input: UpdateOperationInput): Promise<Operation | null>
  updateStatus(
    id: number,
    status: OperationStatus,
    extra?: {
      startedAt?: Date
      completedAt?: Date
      cancelledAt?: Date
      cancellationReason?: string | null
    }
  ): Promise<Operation | null>
  delete(id: number): Promise<boolean>

  txFindById(ctx: TransactionContext, id: number): Promise<Operation | null>
  txCreate(ctx: TransactionContext, input: CreateOperationInput): Promise<Operation>
  txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdateOperationInput
  ): Promise<Operation | null>
  txUpdateStatus(
    ctx: TransactionContext,
    id: number,
    status: OperationStatus,
    extra?: {
      startedAt?: Date
      completedAt?: Date
      cancelledAt?: Date
      cancellationReason?: string | null
    }
  ): Promise<Operation | null>
  txDelete(ctx: TransactionContext, id: number): Promise<boolean>
}
