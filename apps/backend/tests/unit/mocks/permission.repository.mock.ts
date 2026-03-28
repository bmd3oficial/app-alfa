import { mock } from 'bun:test'
import type {
  CreatePermissionInput,
  PermissionRepository,
  UpdatePermissionInput,
} from '@/enterprise/identity/domain/permission.repository'
import type { Permission } from '@/enterprise/identity/domain/permission-group.entity'
import type { TransactionContext } from '@/shared/domain/unit-of-work'

export function createMockPermissionRepository(): PermissionRepository & {
  _reset: () => void
  _setFindByIdResult: (result: Permission | null) => void
  _setFindByCodeResult: (result: Permission | null) => void
  _setFindAllResult: (result: Permission[]) => void
  _setFindByIdsResult: (result: Permission[]) => void
  _setCreateResult: (result: Permission) => void
  _setUpdateResult: (result: Permission | null) => void
  _setDeleteResult: (result: boolean) => void
  _setTxFindByCodeResult: (result: Permission | null) => void
  _setTxFindByIdResult: (result: Permission | null) => void
  _setTxFindByIdsResult: (result: Permission[]) => void
  _setTxCreateResult: (result: Permission) => void
  _setTxUpdateResult: (result: Permission | null) => void
  _setTxDeleteResult: (result: boolean) => void
} {
  let findByIdResult: Permission | null = null
  let findByCodeResult: Permission | null = null
  let findAllResult: Permission[] = []
  let findByIdsResult: Permission[] = []
  let createResult: Permission | null = null
  let updateResult: Permission | null = null
  let deleteResult = false
  let txFindByCodeResult: Permission | null = null
  let txFindByIdResult: Permission | null = null
  let txFindByIdsResult: Permission[] = []
  let txCreateResult: Permission | null = null
  let txUpdateResult: Permission | null = null
  let txDeleteResult = false

  const mockRepo: PermissionRepository = {
    findById: mock(async (_id: number) => findByIdResult),
    findByCode: mock(async (_code: string) => findByCodeResult),
    findAll: mock(async (_options?: { module?: string }) => findAllResult),
    findByIds: mock(async (_ids: number[]) => findByIdsResult),
    findByCodes: mock(async (_codes: string[]) => findAllResult),
    create: mock(async (_input: CreatePermissionInput) => createResult!),
    update: mock(async (_id: number, _input: UpdatePermissionInput) => updateResult),
    delete: mock(async (_id: number) => deleteResult),

    txFindById: mock(async (_ctx: TransactionContext, _id: number) => txFindByIdResult),
    txFindByIds: mock(async (_ctx: TransactionContext, _ids: number[]) => txFindByIdsResult),
    txFindByCode: mock(async (_ctx: TransactionContext, _code: string) => txFindByCodeResult),
    txCreate: mock(
      async (_ctx: TransactionContext, _input: CreatePermissionInput) => txCreateResult!
    ),
    txUpdate: mock(
      async (_ctx: TransactionContext, _id: number, _input: UpdatePermissionInput) => txUpdateResult
    ),
    txDelete: mock(async (_ctx: TransactionContext, _id: number) => txDeleteResult),
  }

  return {
    ...mockRepo,
    _reset: () => {
      findByIdResult = null
      findByCodeResult = null
      findAllResult = []
      findByIdsResult = []
      createResult = null
      updateResult = null
      deleteResult = false
      txFindByCodeResult = null
      txFindByIdResult = null
      txFindByIdsResult = []
      txCreateResult = null
      txUpdateResult = null
      txDeleteResult = false
      for (const fn of Object.values(mockRepo)) {
        if (typeof fn === 'function') {
          ;(fn as ReturnType<typeof mock>).mockClear()
        }
      }
    },
    _setFindByIdResult: (result: Permission | null) => {
      findByIdResult = result
    },
    _setFindByCodeResult: (result: Permission | null) => {
      findByCodeResult = result
    },
    _setFindAllResult: (result: Permission[]) => {
      findAllResult = result
    },
    _setFindByIdsResult: (result: Permission[]) => {
      findByIdsResult = result
    },
    _setCreateResult: (result: Permission) => {
      createResult = result
    },
    _setUpdateResult: (result: Permission | null) => {
      updateResult = result
    },
    _setDeleteResult: (result: boolean) => {
      deleteResult = result
    },
    _setTxFindByCodeResult: (result: Permission | null) => {
      txFindByCodeResult = result
    },
    _setTxFindByIdResult: (result: Permission | null) => {
      txFindByIdResult = result
    },
    _setTxFindByIdsResult: (result: Permission[]) => {
      txFindByIdsResult = result
    },
    _setTxCreateResult: (result: Permission) => {
      txCreateResult = result
    },
    _setTxUpdateResult: (result: Permission | null) => {
      txUpdateResult = result
    },
    _setTxDeleteResult: (result: boolean) => {
      txDeleteResult = result
    },
  }
}
