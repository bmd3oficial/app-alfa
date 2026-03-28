import { mock } from 'bun:test'
import type { Client, ClientContract, ClientStats } from '@/enterprise/clients/domain/client.entity'
import type {
  ClientRepository,
  CreateClientInput,
  ListClientsOptions,
  UpdateClientInput,
} from '@/enterprise/clients/domain/client.repository'
import type { TransactionContext } from '@/shared/domain/unit-of-work'

/**
 * Creates a mock ClientRepository with configurable results.
 */
export function createMockClientRepository(): ClientRepository & {
  _reset: () => void
  _setFindByIdResult: (client: Client | null) => void
  _setFindByTaxIdResult: (client: Client | null) => void
  _setFindAllResult: (clients: Client[]) => void
  _setCountResult: (count: number) => void
  _setCreateResult: (client: Client) => void
  _setUpdateResult: (client: Client | null) => void
  _setDeleteResult: (success: boolean) => void
  _setSoftDeleteResult: (success: boolean) => void
  _setGetStatsResult: (stats: ClientStats | null) => void
  _setGetContractsResult: (contracts: ClientContract[]) => void
  _setTxFindByIdResult: (client: Client | null) => void
  _setTxFindByTaxIdResult: (client: Client | null) => void
  _setTxCreateResult: (client: Client) => void
  _setTxUpdateResult: (client: Client | null) => void
  _setTxSoftDeleteResult: (success: boolean) => void
} {
  let findByIdResult: Client | null = null
  let findByTaxIdResult: Client | null = null
  let findAllResult: Client[] = []
  let countResult = 0
  let createResult: Client | null = null
  let updateResult: Client | null = null
  let deleteResult = false
  let softDeleteResult = false
  let getStatsResult: ClientStats | null = null
  let getContractsResult: ClientContract[] = []

  let txFindByIdResult: Client | null = null
  let txFindByTaxIdResult: Client | null = null
  let txCreateResult: Client | null = null
  let txUpdateResult: Client | null = null
  let txSoftDeleteResult = false

  const mockRepo: ClientRepository = {
    findById: mock(async (_id: number) => findByIdResult),
    findByTaxId: mock(async (_taxId: string) => findByTaxIdResult),
    findByCnpj: mock(async (_cnpj: string) => findByTaxIdResult),
    findAll: mock(async (_options?: ListClientsOptions) => findAllResult),
    count: mock(async (_options?: Omit<ListClientsOptions, 'limit' | 'offset'>) => countResult),
    create: mock(async (_input: CreateClientInput) => {
      if (!createResult) throw new Error('createResult not set in mock')
      return createResult
    }),
    update: mock(async (_id: number, _input: UpdateClientInput) => updateResult),
    delete: mock(async (_id: number) => deleteResult),
    softDelete: mock(async (_id: number) => softDeleteResult),

    getStats: mock(async (_id: number) => getStatsResult),
    getContracts: mock(async (_id: number) => getContractsResult),

    txFindById: mock(async (_ctx: TransactionContext, _id: number) => txFindByIdResult),
    txFindByTaxId: mock(async (_ctx: TransactionContext, _taxId: string) => txFindByTaxIdResult),
    txFindByCnpj: mock(async (_ctx: TransactionContext, _cnpj: string) => txFindByTaxIdResult),
    txCreate: mock(async (_ctx: TransactionContext, _input: CreateClientInput) => {
      if (!txCreateResult) throw new Error('txCreateResult not set in mock')
      return txCreateResult
    }),
    txUpdate: mock(
      async (_ctx: TransactionContext, _id: number, _input: UpdateClientInput) => txUpdateResult
    ),
    txSoftDelete: mock(async (_ctx: TransactionContext, _id: number) => txSoftDeleteResult),
  }

  return {
    ...mockRepo,
    _reset: () => {
      findByIdResult = null
      findByTaxIdResult = null
      findAllResult = []
      countResult = 0
      createResult = null
      updateResult = null
      deleteResult = false
      softDeleteResult = false
      getStatsResult = null
      getContractsResult = []
      txFindByIdResult = null
      txFindByTaxIdResult = null
      txCreateResult = null
      txUpdateResult = null
      txSoftDeleteResult = false

      Object.values(mockRepo).forEach((method) => {
        if (typeof method === 'function' && 'mockClear' in method) {
          ;(method as ReturnType<typeof mock>).mockClear()
        }
      })
    },
    _setFindByIdResult: (client: Client | null) => {
      findByIdResult = client
    },
    _setFindByTaxIdResult: (client: Client | null) => {
      findByTaxIdResult = client
    },
    _setFindAllResult: (clients: Client[]) => {
      findAllResult = clients
    },
    _setCountResult: (count: number) => {
      countResult = count
    },
    _setCreateResult: (client: Client) => {
      createResult = client
    },
    _setUpdateResult: (client: Client | null) => {
      updateResult = client
    },
    _setDeleteResult: (success: boolean) => {
      deleteResult = success
    },
    _setSoftDeleteResult: (success: boolean) => {
      softDeleteResult = success
    },
    _setGetStatsResult: (stats: ClientStats | null) => {
      getStatsResult = stats
    },
    _setGetContractsResult: (contracts: ClientContract[]) => {
      getContractsResult = contracts
    },
    _setTxFindByIdResult: (client: Client | null) => {
      txFindByIdResult = client
    },
    _setTxFindByTaxIdResult: (client: Client | null) => {
      txFindByTaxIdResult = client
    },
    _setTxCreateResult: (client: Client) => {
      txCreateResult = client
    },
    _setTxUpdateResult: (client: Client | null) => {
      txUpdateResult = client
    },
    _setTxSoftDeleteResult: (success: boolean) => {
      txSoftDeleteResult = success
    },
  }
}
