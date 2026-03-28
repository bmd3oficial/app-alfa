import { mock } from 'bun:test'
import type {
  Account,
  AccountAttachment,
  AccountStatus,
  AccountType,
} from '@/enterprise/finance/domain/account.entity'
import type {
  AccountRepository,
  CreateAccountInput,
  CreateAttachmentInput,
  ListAccountsFilters,
  UpdateAccountInput,
} from '@/enterprise/finance/domain/account.repository'
import type { TransactionContext } from '@/shared/domain/unit-of-work'

export function createMockAccountRepository(): AccountRepository & {
  _reset: () => void
  _setFindByIdResult: (result: Account | null) => void
  _setFindAllResult: (result: Account[]) => void
  _setFindOverdueResult: (result: Account[]) => void
  _setFindByStatusResult: (result: Account[]) => void
  _setCreateResult: (result: Account) => void
  _setUpdateResult: (result: Account | null) => void
  _setDeleteResult: (result: boolean) => void
  _setMarkAsPaidResult: (result: Account | null) => void
  _setBulkMarkAsPaidResult: (result: number) => void
  _setBulkDeleteResult: (result: number) => void
  _setFindAttachmentByIdResult: (result: AccountAttachment | null) => void
  _setFindAttachmentsByAccountIdResult: (result: AccountAttachment[]) => void
  _setCreateAttachmentResult: (result: AccountAttachment) => void
  _setDeleteAttachmentResult: (result: boolean) => void
} {
  let findByIdResult: Account | null = null
  let findAllResult: Account[] = []
  let findOverdueResult: Account[] = []
  let findByStatusResult: Account[] = []
  let createResult: Account | null = null
  let updateResult: Account | null = null
  let deleteResult = false
  let markAsPaidResult: Account | null = null
  let bulkMarkAsPaidResult = 0
  let bulkDeleteResult = 0
  let findAttachmentByIdResult: AccountAttachment | null = null
  let findAttachmentsByAccountIdResult: AccountAttachment[] = []
  let createAttachmentResult: AccountAttachment | null = null
  let deleteAttachmentResult = false

  const mockRepo: AccountRepository = {
    findById: mock(async (_id: number): Promise<Account | null> => findByIdResult),
    findAll: mock(async (_filters: ListAccountsFilters): Promise<Account[]> => findAllResult),
    findOverdue: mock(async (_accountType?: AccountType): Promise<Account[]> => findOverdueResult),
    findByStatus: mock(
      async (_status: AccountStatus, _accountType?: AccountType): Promise<Account[]> =>
        findByStatusResult
    ),
    create: mock(async (_input: CreateAccountInput): Promise<Account> => createResult!),
    update: mock(
      async (_id: number, _input: UpdateAccountInput): Promise<Account | null> => updateResult
    ),
    delete: mock(async (_id: number): Promise<boolean> => deleteResult),
    markAsPaid: mock(async (_id: number): Promise<Account | null> => markAsPaidResult),
    bulkMarkAsPaid: mock(async (_ids: number[]): Promise<number> => bulkMarkAsPaidResult),
    bulkDelete: mock(async (_ids: number[]): Promise<number> => bulkDeleteResult),

    txFindById: mock(
      async (_ctx: TransactionContext, _id: number): Promise<Account | null> => findByIdResult
    ),
    txCreate: mock(
      async (_ctx: TransactionContext, _input: CreateAccountInput): Promise<Account> =>
        createResult!
    ),
    txUpdate: mock(
      async (
        _ctx: TransactionContext,
        _id: number,
        _input: UpdateAccountInput
      ): Promise<Account | null> => updateResult
    ),
    txDelete: mock(async (_ctx: TransactionContext, _id: number): Promise<boolean> => deleteResult),
    txMarkAsPaid: mock(
      async (_ctx: TransactionContext, _id: number): Promise<Account | null> => markAsPaidResult
    ),

    findAttachmentById: mock(
      async (_id: number): Promise<AccountAttachment | null> => findAttachmentByIdResult
    ),
    findAttachmentsByAccountId: mock(
      async (_accountId: number): Promise<AccountAttachment[]> => findAttachmentsByAccountIdResult
    ),
    createAttachment: mock(
      async (_input: CreateAttachmentInput): Promise<AccountAttachment> => createAttachmentResult!
    ),
    deleteAttachment: mock(async (_id: number): Promise<boolean> => deleteAttachmentResult),
  }

  return {
    ...mockRepo,
    _reset: () => {
      findByIdResult = null
      findAllResult = []
      findOverdueResult = []
      findByStatusResult = []
      createResult = null
      updateResult = null
      deleteResult = false
      markAsPaidResult = null
      bulkMarkAsPaidResult = 0
      bulkDeleteResult = 0
      findAttachmentByIdResult = null
      findAttachmentsByAccountIdResult = []
      createAttachmentResult = null
      deleteAttachmentResult = false
      for (const fn of Object.values(mockRepo)) {
        if (typeof fn === 'function') {
          ;(fn as ReturnType<typeof mock>).mockClear()
        }
      }
    },
    _setFindByIdResult: (result: Account | null) => {
      findByIdResult = result
    },
    _setFindAllResult: (result: Account[]) => {
      findAllResult = result
    },
    _setFindOverdueResult: (result: Account[]) => {
      findOverdueResult = result
    },
    _setFindByStatusResult: (result: Account[]) => {
      findByStatusResult = result
    },
    _setCreateResult: (result: Account) => {
      createResult = result
    },
    _setUpdateResult: (result: Account | null) => {
      updateResult = result
    },
    _setDeleteResult: (result: boolean) => {
      deleteResult = result
    },
    _setMarkAsPaidResult: (result: Account | null) => {
      markAsPaidResult = result
    },
    _setBulkMarkAsPaidResult: (result: number) => {
      bulkMarkAsPaidResult = result
    },
    _setBulkDeleteResult: (result: number) => {
      bulkDeleteResult = result
    },
    _setFindAttachmentByIdResult: (result: AccountAttachment | null) => {
      findAttachmentByIdResult = result
    },
    _setFindAttachmentsByAccountIdResult: (result: AccountAttachment[]) => {
      findAttachmentsByAccountIdResult = result
    },
    _setCreateAttachmentResult: (result: AccountAttachment) => {
      createAttachmentResult = result
    },
    _setDeleteAttachmentResult: (result: boolean) => {
      deleteAttachmentResult = result
    },
  }
}
