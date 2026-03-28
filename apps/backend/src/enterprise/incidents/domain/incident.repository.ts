import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { CreateIncidentInput, Incident, UpdateIncidentInput } from './incident.entity'

export interface ListIncidentsOptions {
  limit?: number
  offset?: number
  search?: string
}

export interface IncidentRepository {
  findById(id: number): Promise<Incident | null>
  findAll(options?: ListIncidentsOptions): Promise<Incident[]>
  create(input: CreateIncidentInput): Promise<Incident>
  update(id: number, input: UpdateIncidentInput): Promise<Incident | null>
  delete(id: number): Promise<boolean>
  deleteByIds(ids: number[]): Promise<number>

  txFindById(ctx: TransactionContext, id: number): Promise<Incident | null>
  txCreate(ctx: TransactionContext, input: CreateIncidentInput): Promise<Incident>
  txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdateIncidentInput
  ): Promise<Incident | null>
  txDelete(ctx: TransactionContext, id: number): Promise<boolean>
  txDeleteByIds(ctx: TransactionContext, ids: number[]): Promise<number>
}
