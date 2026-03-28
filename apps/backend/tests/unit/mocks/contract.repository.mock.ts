import { mock } from 'bun:test'
import type {
  Contract,
  ContractSimple,
  ContractSummary,
  ContractWithClient,
  ExpiringContract,
} from '@/enterprise/contracts/domain/contract.entity'
import type {
  ContractRepository,
  CreateContractInput,
  ListContractsOptions,
  UpdateContractInput,
} from '@/enterprise/contracts/domain/contract.repository'
import type { TransactionContext } from '@/shared/domain/unit-of-work'

/**
 * Creates a mock ContractRepository with configurable results.
 */
export function createMockContractRepository(): ContractRepository & {
  _reset: () => void
  _setFindByIdResult: (contract: Contract | null) => void
  _setFindByIdWithClientResult: (contract: ContractWithClient | null) => void
  _setFindByContractNumberResult: (contract: Contract | null) => void
  _setFindAllResult: (contracts: ContractWithClient[]) => void
  _setFindAllSimpleResult: (contracts: ContractSimple[]) => void
  _setCountResult: (count: number) => void
  _setCreateResult: (contract: Contract) => void
  _setUpdateResult: (contract: Contract | null) => void
  _setDeleteResult: (success: boolean) => void
  _setGetSummaryResult: (summary: ContractSummary) => void
  _setGetExpiringContractsResult: (contracts: ExpiringContract[]) => void
  _setUpdateConsumedQuantityResult: (contract: Contract | null) => void
  _setUpdateProgressPercentageResult: (contract: Contract | null) => void
  _setTxFindByIdResult: (contract: Contract | null) => void
  _setTxFindByContractNumberResult: (contract: Contract | null) => void
  _setTxCreateResult: (contract: Contract) => void
  _setTxUpdateResult: (contract: Contract | null) => void
  _setTxDeleteResult: (success: boolean) => void
  _setTxUpdateConsumedQuantityResult: (contract: Contract | null) => void
  _setTxUpdateProgressPercentageResult: (contract: Contract | null) => void
} {
  let findByIdResult: Contract | null = null
  let findByIdWithClientResult: ContractWithClient | null = null
  let findByContractNumberResult: Contract | null = null
  let findAllResult: ContractWithClient[] = []
  let findAllSimpleResult: ContractSimple[] = []
  let countResult = 0
  let createResult: Contract | null = null
  let updateResult: Contract | null = null
  let deleteResult = false
  let getSummaryResult: ContractSummary = {
    total: 0,
    active: 0,
    inactive: 0,
    suspended: 0,
    closed: 0,
    expired: 0,
    totalValue: 0,
    totalQuantity: 0,
    consumedQuantity: 0,
  }
  let getExpiringContractsResult: ExpiringContract[] = []
  let updateConsumedQuantityResult: Contract | null = null
  let updateProgressPercentageResult: Contract | null = null

  let txFindByIdResult: Contract | null = null
  let txFindByContractNumberResult: Contract | null = null
  let txCreateResult: Contract | null = null
  let txUpdateResult: Contract | null = null
  let txDeleteResult = false
  let txUpdateConsumedQuantityResult: Contract | null = null
  let txUpdateProgressPercentageResult: Contract | null = null

  const mockRepo: ContractRepository = {
    findById: mock(async (_id: number) => findByIdResult),
    findByIdWithClient: mock(async (_id: number) => findByIdWithClientResult),
    findByContractNumber: mock(async (_contractNumber: string) => findByContractNumberResult),
    findAll: mock(async (_options?: ListContractsOptions) => findAllResult),
    findAllSimple: mock(async () => findAllSimpleResult),
    count: mock(async (_options?: Omit<ListContractsOptions, 'limit' | 'offset'>) => countResult),
    create: mock(async (_input: CreateContractInput) => {
      if (!createResult) throw new Error('createResult not set in mock')
      return createResult
    }),
    update: mock(async (_id: number, _input: UpdateContractInput) => updateResult),
    delete: mock(async (_id: number) => deleteResult),

    getSummary: mock(async () => getSummaryResult),
    getExpiringContracts: mock(async (_daysThreshold: number) => getExpiringContractsResult),

    updateConsumedQuantity: mock(
      async (_id: number, _consumedQuantity: string) => updateConsumedQuantityResult
    ),
    updateProgressPercentage: mock(
      async (_id: number, _progressPercentage: number) => updateProgressPercentageResult
    ),

    txFindById: mock(async (_ctx: TransactionContext, _id: number) => txFindByIdResult),
    txFindByContractNumber: mock(
      async (_ctx: TransactionContext, _contractNumber: string) => txFindByContractNumberResult
    ),
    txCreate: mock(async (_ctx: TransactionContext, _input: CreateContractInput) => {
      if (!txCreateResult) throw new Error('txCreateResult not set in mock')
      return txCreateResult
    }),
    txUpdate: mock(
      async (_ctx: TransactionContext, _id: number, _input: UpdateContractInput) => txUpdateResult
    ),
    txDelete: mock(async (_ctx: TransactionContext, _id: number) => txDeleteResult),
    txUpdateConsumedQuantity: mock(
      async (_ctx: TransactionContext, _id: number, _consumedQuantity: string) =>
        txUpdateConsumedQuantityResult
    ),
    txUpdateProgressPercentage: mock(
      async (_ctx: TransactionContext, _id: number, _progressPercentage: number) =>
        txUpdateProgressPercentageResult
    ),
  }

  return {
    ...mockRepo,
    _reset: () => {
      findByIdResult = null
      findByIdWithClientResult = null
      findByContractNumberResult = null
      findAllResult = []
      findAllSimpleResult = []
      countResult = 0
      createResult = null
      updateResult = null
      deleteResult = false
      getSummaryResult = {
        total: 0,
        active: 0,
        inactive: 0,
        suspended: 0,
        closed: 0,
        expired: 0,
        totalValue: 0,
        totalQuantity: 0,
        consumedQuantity: 0,
      }
      getExpiringContractsResult = []
      updateConsumedQuantityResult = null
      updateProgressPercentageResult = null
      txFindByIdResult = null
      txFindByContractNumberResult = null
      txCreateResult = null
      txUpdateResult = null
      txDeleteResult = false
      txUpdateConsumedQuantityResult = null
      txUpdateProgressPercentageResult = null

      Object.values(mockRepo).forEach((method) => {
        if (typeof method === 'function' && 'mockClear' in method) {
          ;(method as ReturnType<typeof mock>).mockClear()
        }
      })
    },
    _setFindByIdResult: (contract: Contract | null) => {
      findByIdResult = contract
    },
    _setFindByIdWithClientResult: (contract: ContractWithClient | null) => {
      findByIdWithClientResult = contract
    },
    _setFindByContractNumberResult: (contract: Contract | null) => {
      findByContractNumberResult = contract
    },
    _setFindAllResult: (contracts: ContractWithClient[]) => {
      findAllResult = contracts
    },
    _setFindAllSimpleResult: (contracts: ContractSimple[]) => {
      findAllSimpleResult = contracts
    },
    _setCountResult: (count: number) => {
      countResult = count
    },
    _setCreateResult: (contract: Contract) => {
      createResult = contract
    },
    _setUpdateResult: (contract: Contract | null) => {
      updateResult = contract
    },
    _setDeleteResult: (success: boolean) => {
      deleteResult = success
    },
    _setGetSummaryResult: (summary: ContractSummary) => {
      getSummaryResult = summary
    },
    _setGetExpiringContractsResult: (contracts: ExpiringContract[]) => {
      getExpiringContractsResult = contracts
    },
    _setUpdateConsumedQuantityResult: (contract: Contract | null) => {
      updateConsumedQuantityResult = contract
    },
    _setUpdateProgressPercentageResult: (contract: Contract | null) => {
      updateProgressPercentageResult = contract
    },
    _setTxFindByIdResult: (contract: Contract | null) => {
      txFindByIdResult = contract
    },
    _setTxFindByContractNumberResult: (contract: Contract | null) => {
      txFindByContractNumberResult = contract
    },
    _setTxCreateResult: (contract: Contract) => {
      txCreateResult = contract
    },
    _setTxUpdateResult: (contract: Contract | null) => {
      txUpdateResult = contract
    },
    _setTxDeleteResult: (success: boolean) => {
      txDeleteResult = success
    },
    _setTxUpdateConsumedQuantityResult: (contract: Contract | null) => {
      txUpdateConsumedQuantityResult = contract
    },
    _setTxUpdateProgressPercentageResult: (contract: Contract | null) => {
      txUpdateProgressPercentageResult = contract
    },
  }
}
