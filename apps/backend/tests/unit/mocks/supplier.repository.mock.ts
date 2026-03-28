import { mock } from 'bun:test'
import type {
  Supplier,
  SupplierCategory,
  SupplierStats,
  SupplierTransaction,
} from '@/enterprise/suppliers/domain/supplier.entity'
import type {
  CreateSupplierInput,
  ListSuppliersOptions,
  SupplierRepository,
  UpdateSupplierInput,
} from '@/enterprise/suppliers/domain/supplier.repository'
import type { TransactionContext } from '@/shared/domain/unit-of-work'

/**
 * Creates a mock SupplierRepository with configurable results.
 */
export function createMockSupplierRepository(): SupplierRepository & {
  _reset: () => void
  _setFindByIdResult: (supplier: Supplier | null) => void
  _setFindByDocumentResult: (supplier: Supplier | null) => void
  _setFindAllResult: (suppliers: Supplier[]) => void
  _setCountResult: (count: number) => void
  _setCreateResult: (supplier: Supplier) => void
  _setUpdateResult: (supplier: Supplier | null) => void
  _setDeleteResult: (success: boolean) => void
  _setSoftDeleteResult: (success: boolean) => void
  _setToggleActiveResult: (supplier: Supplier | null) => void
  _setGetStatsResult: (stats: SupplierStats | null) => void
  _setGetCategoriesResult: (categories: SupplierCategory[]) => void
  _setGetTransactionsResult: (transactions: SupplierTransaction[]) => void
  _setTxFindByIdResult: (supplier: Supplier | null) => void
  _setTxFindByDocumentResult: (supplier: Supplier | null) => void
  _setTxCreateResult: (supplier: Supplier) => void
  _setTxUpdateResult: (supplier: Supplier | null) => void
} {
  let findByIdResult: Supplier | null = null
  let findByDocumentResult: Supplier | null = null
  let findAllResult: Supplier[] = []
  let countResult = 0
  let createResult: Supplier | null = null
  let updateResult: Supplier | null = null
  let deleteResult = false
  let softDeleteResult = false
  let toggleActiveResult: Supplier | null = null
  let getStatsResult: SupplierStats | null = null
  let getCategoriesResult: SupplierCategory[] = []
  let getTransactionsResult: SupplierTransaction[] = []

  let txFindByIdResult: Supplier | null = null
  let txFindByDocumentResult: Supplier | null = null
  let txCreateResult: Supplier | null = null
  let txUpdateResult: Supplier | null = null

  const mockRepo: SupplierRepository = {
    findById: mock(async (_id: number) => findByIdResult),
    findByDocument: mock(async (_document: string) => findByDocumentResult),
    findAll: mock(async (_options?: ListSuppliersOptions) => findAllResult),
    count: mock(async (_options?: Omit<ListSuppliersOptions, 'limit' | 'offset'>) => countResult),
    create: mock(async (_input: CreateSupplierInput) => {
      if (!createResult) throw new Error('createResult not set in mock')
      return createResult
    }),
    update: mock(async (_id: number, _input: UpdateSupplierInput) => updateResult),
    delete: mock(async (_id: number) => deleteResult),
    softDelete: mock(async (_id: number) => softDeleteResult),
    toggleActive: mock(async (_id: number) => toggleActiveResult),

    getStats: mock(async (_id: number) => getStatsResult),
    getCategories: mock(async () => getCategoriesResult),
    getTransactions: mock(async (_id: number) => getTransactionsResult),

    txFindById: mock(async (_ctx: TransactionContext, _id: number) => txFindByIdResult),
    txFindByDocument: mock(
      async (_ctx: TransactionContext, _document: string) => txFindByDocumentResult
    ),
    txCreate: mock(async (_ctx: TransactionContext, _input: CreateSupplierInput) => {
      if (!txCreateResult) throw new Error('txCreateResult not set in mock')
      return txCreateResult
    }),
    txUpdate: mock(
      async (_ctx: TransactionContext, _id: number, _input: UpdateSupplierInput) => txUpdateResult
    ),
  }

  return {
    ...mockRepo,
    _reset: () => {
      findByIdResult = null
      findByDocumentResult = null
      findAllResult = []
      countResult = 0
      createResult = null
      updateResult = null
      deleteResult = false
      softDeleteResult = false
      toggleActiveResult = null
      getStatsResult = null
      getCategoriesResult = []
      getTransactionsResult = []
      txFindByIdResult = null
      txFindByDocumentResult = null
      txCreateResult = null
      txUpdateResult = null

      Object.values(mockRepo).forEach((method) => {
        if (typeof method === 'function' && 'mockClear' in method) {
          ;(method as ReturnType<typeof mock>).mockClear()
        }
      })
    },
    _setFindByIdResult: (supplier: Supplier | null) => {
      findByIdResult = supplier
    },
    _setFindByDocumentResult: (supplier: Supplier | null) => {
      findByDocumentResult = supplier
    },
    _setFindAllResult: (suppliers: Supplier[]) => {
      findAllResult = suppliers
    },
    _setCountResult: (count: number) => {
      countResult = count
    },
    _setCreateResult: (supplier: Supplier) => {
      createResult = supplier
    },
    _setUpdateResult: (supplier: Supplier | null) => {
      updateResult = supplier
    },
    _setDeleteResult: (success: boolean) => {
      deleteResult = success
    },
    _setSoftDeleteResult: (success: boolean) => {
      softDeleteResult = success
    },
    _setToggleActiveResult: (supplier: Supplier | null) => {
      toggleActiveResult = supplier
    },
    _setGetStatsResult: (stats: SupplierStats | null) => {
      getStatsResult = stats
    },
    _setGetCategoriesResult: (categories: SupplierCategory[]) => {
      getCategoriesResult = categories
    },
    _setGetTransactionsResult: (transactions: SupplierTransaction[]) => {
      getTransactionsResult = transactions
    },
    _setTxFindByIdResult: (supplier: Supplier | null) => {
      txFindByIdResult = supplier
    },
    _setTxFindByDocumentResult: (supplier: Supplier | null) => {
      txFindByDocumentResult = supplier
    },
    _setTxCreateResult: (supplier: Supplier) => {
      txCreateResult = supplier
    },
    _setTxUpdateResult: (supplier: Supplier | null) => {
      txUpdateResult = supplier
    },
  }
}
