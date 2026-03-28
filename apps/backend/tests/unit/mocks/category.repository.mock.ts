import { mock } from 'bun:test'
import type { AccountCategory } from '@/enterprise/finance/domain/account.entity'
import type {
  CategoryRepository,
  CreateCategoryInput,
  UpdateCategoryInput,
} from '@/enterprise/finance/domain/account.repository'

export function createMockCategoryRepository(): CategoryRepository & {
  _reset: () => void
  _setFindByIdResult: (result: AccountCategory | null) => void
  _setFindAllResult: (result: AccountCategory[]) => void
  _setCreateResult: (result: AccountCategory) => void
  _setUpdateResult: (result: AccountCategory | null) => void
  _setDeleteResult: (result: boolean) => void
} {
  let findByIdResult: AccountCategory | null = null
  let findAllResult: AccountCategory[] = []
  let createResult: AccountCategory | null = null
  let updateResult: AccountCategory | null = null
  let deleteResult = false

  const mockRepo: CategoryRepository = {
    findById: mock(async (_id: number): Promise<AccountCategory | null> => findByIdResult),
    findAll: mock(
      async (_options?: {
        activeOnly?: boolean
        skip?: number
        limit?: number
      }): Promise<AccountCategory[]> => findAllResult
    ),
    create: mock(async (_input: CreateCategoryInput): Promise<AccountCategory> => createResult!),
    update: mock(
      async (_id: number, _input: UpdateCategoryInput): Promise<AccountCategory | null> =>
        updateResult
    ),
    delete: mock(async (_id: number): Promise<boolean> => deleteResult),
  }

  return {
    ...mockRepo,
    _reset: () => {
      findByIdResult = null
      findAllResult = []
      createResult = null
      updateResult = null
      deleteResult = false
      for (const fn of Object.values(mockRepo)) {
        if (typeof fn === 'function') {
          ;(fn as ReturnType<typeof mock>).mockClear()
        }
      }
    },
    _setFindByIdResult: (result: AccountCategory | null) => {
      findByIdResult = result
    },
    _setFindAllResult: (result: AccountCategory[]) => {
      findAllResult = result
    },
    _setCreateResult: (result: AccountCategory) => {
      createResult = result
    },
    _setUpdateResult: (result: AccountCategory | null) => {
      updateResult = result
    },
    _setDeleteResult: (result: boolean) => {
      deleteResult = result
    },
  }
}
