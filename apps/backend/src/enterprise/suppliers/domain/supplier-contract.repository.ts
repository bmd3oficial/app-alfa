import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type {
  CreateSupplierContractInput,
  ListSupplierContractsOptions,
  ListSupplierContractsResult,
  SupplierContract,
  UpdateSupplierContractInput,
} from './supplier-contract.entity'

export interface SupplierContractRepository {
  findById(id: number): Promise<SupplierContract | null>

  findBySupplier(
    supplierId: number,
    options?: Omit<ListSupplierContractsOptions, 'supplierId'>
  ): Promise<ListSupplierContractsResult>

  findAll(options?: ListSupplierContractsOptions): Promise<ListSupplierContractsResult>

  count(options?: Omit<ListSupplierContractsOptions, 'limit' | 'offset'>): Promise<number>

  create(input: CreateSupplierContractInput): Promise<SupplierContract>

  update(id: number, input: UpdateSupplierContractInput): Promise<SupplierContract | null>

  delete(id: number): Promise<boolean>

  txFindById(ctx: TransactionContext, id: number): Promise<SupplierContract | null>
  txCreate(ctx: TransactionContext, input: CreateSupplierContractInput): Promise<SupplierContract>
  txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdateSupplierContractInput
  ): Promise<SupplierContract | null>
  txDelete(ctx: TransactionContext, id: number): Promise<boolean>
}
