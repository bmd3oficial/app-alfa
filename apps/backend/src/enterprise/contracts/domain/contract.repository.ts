import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type {
  Contract,
  ContractSimple,
  ContractStatus,
  ContractSummary,
  ContractWithClient,
  ExpiringContract,
} from './contract.entity'
import type { ContractId } from './value-objects/contract-id'

export interface CreateContractInput {
  contractNumber?: string | null
  title: string
  description?: string | null
  contractType?: string | null
  clientId: number
  contractValue?: string | null
  monthlyValue?: string | null
  unitType?: string | null
  totalQuantity?: string | null
  unitPrice?: string | null
  pricePerTon?: string | null
  issRate?: string | null
  irRate?: string | null
  localColeta?: string | null
  valorDisposicao?: string | null
  valorCobrado?: string | null
  valorViagem?: string | null
  valorKmRodado?: string | null
  aliquota?: string | null
  startDate: Date
  endDate: Date
  signingDate?: Date | null
  status?: ContractStatus
  paymentTerms?: string | null
  deliveryTerms?: string | null
  billingFrequency?: string | null
  observations?: string | null
  contractConditions?: string | null
  renewalTerms?: string | null
  alertDaysBeforeExpiry?: number | null
  autoRenewal?: boolean | null
  renewalPeriodMonths?: number | null
  userId: string
}

export interface UpdateContractInput {
  contractNumber?: string | null
  title?: string
  description?: string | null
  contractType?: string | null
  clientId?: number
  contractValue?: string | null
  monthlyValue?: string | null
  unitType?: string | null
  totalQuantity?: string | null
  unitPrice?: string | null
  pricePerTon?: string | null
  issRate?: string | null
  irRate?: string | null
  localColeta?: string | null
  valorDisposicao?: string | null
  valorCobrado?: string | null
  valorViagem?: string | null
  valorKmRodado?: string | null
  aliquota?: string | null
  startDate?: Date
  endDate?: Date
  signingDate?: Date | null
  status?: ContractStatus
  paymentTerms?: string | null
  deliveryTerms?: string | null
  billingFrequency?: string | null
  observations?: string | null
  contractConditions?: string | null
  renewalTerms?: string | null
  alertDaysBeforeExpiry?: number | null
  autoRenewal?: boolean | null
  renewalPeriodMonths?: number | null
}

export interface ListContractsOptions {
  limit?: number
  offset?: number
  search?: string
  status?: ContractStatus
  clientId?: number
}

/**
 * Repository port for Contract aggregate.
 * Uses ContractId branded type to prevent accidentally mixing contract IDs with other numeric IDs.
 */
export interface ContractRepository {
  findById(id: ContractId): Promise<Contract | null>
  findByIdWithClient(id: ContractId): Promise<ContractWithClient | null>
  findByContractNumber(contractNumber: string): Promise<Contract | null>
  findAll(options?: ListContractsOptions): Promise<ContractWithClient[]>
  findAllSimple(): Promise<ContractSimple[]>
  count(options?: Omit<ListContractsOptions, 'limit' | 'offset'>): Promise<number>
  create(input: CreateContractInput): Promise<Contract>
  update(id: ContractId, input: UpdateContractInput): Promise<Contract | null>
  delete(id: ContractId): Promise<boolean>

  getSummary(): Promise<ContractSummary>
  getExpiringContracts(daysThreshold: number): Promise<ExpiringContract[]>

  updateConsumedQuantity(id: ContractId, consumedQuantity: string): Promise<Contract | null>
  updateProgressPercentage(id: ContractId, progressPercentage: number): Promise<Contract | null>

  txFindById(ctx: TransactionContext, id: ContractId): Promise<Contract | null>
  txFindByContractNumber(ctx: TransactionContext, contractNumber: string): Promise<Contract | null>
  txCreate(ctx: TransactionContext, input: CreateContractInput): Promise<Contract>
  txUpdate(
    ctx: TransactionContext,
    id: ContractId,
    input: UpdateContractInput
  ): Promise<Contract | null>
  txDelete(ctx: TransactionContext, id: ContractId): Promise<boolean>
  txUpdateConsumedQuantity(
    ctx: TransactionContext,
    id: ContractId,
    consumedQuantity: string
  ): Promise<Contract | null>
  txUpdateProgressPercentage(
    ctx: TransactionContext,
    id: ContractId,
    progressPercentage: number
  ): Promise<Contract | null>
}
