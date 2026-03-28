import { mock } from 'bun:test'
import type { BankAccount } from '@/enterprise/finance/domain/account.entity'
import type {
  BankAccountRepository,
  CreateBankAccountInput,
  UpdateBankAccountInput,
} from '@/enterprise/finance/domain/account.repository'

export function createMockBankAccountRepository(): BankAccountRepository & {
  _reset: () => void
  _setFindByIdResult: (result: BankAccount | null) => void
  _setFindAllResult: (result: BankAccount[]) => void
  _setCreateResult: (result: BankAccount) => void
  _setUpdateResult: (result: BankAccount | null) => void
  _setDeleteResult: (result: boolean) => void
} {
  let findByIdResult: BankAccount | null = null
  let findAllResult: BankAccount[] = []
  let createResult: BankAccount | null = null
  let updateResult: BankAccount | null = null
  let deleteResult = false

  const mockRepo: BankAccountRepository = {
    findById: mock(async (_id: number): Promise<BankAccount | null> => findByIdResult),
    findAll: mock(
      async (_options?: {
        activeOnly?: boolean
        search?: string
        skip?: number
        limit?: number
      }): Promise<BankAccount[]> => findAllResult
    ),
    create: mock(async (_input: CreateBankAccountInput): Promise<BankAccount> => createResult!),
    update: mock(
      async (_id: number, _input: UpdateBankAccountInput): Promise<BankAccount | null> =>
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
    _setFindByIdResult: (result: BankAccount | null) => {
      findByIdResult = result
    },
    _setFindAllResult: (result: BankAccount[]) => {
      findAllResult = result
    },
    _setCreateResult: (result: BankAccount) => {
      createResult = result
    },
    _setUpdateResult: (result: BankAccount | null) => {
      updateResult = result
    },
    _setDeleteResult: (result: boolean) => {
      deleteResult = result
    },
  }
}
