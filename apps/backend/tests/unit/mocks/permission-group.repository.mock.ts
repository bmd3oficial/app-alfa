import { mock } from 'bun:test'
import type {
  PermissionGroup,
  PermissionGroupWithPermissions,
} from '@/enterprise/identity/domain/permission-group.entity'
import type {
  CreatePermissionGroupInput,
  PermissionGroupRepository,
  UpdatePermissionGroupInput,
} from '@/enterprise/identity/domain/permission-group.repository'
import type { TransactionContext } from '@/shared/domain/unit-of-work'

export function createMockPermissionGroupRepository(): PermissionGroupRepository & {
  _reset: () => void
  _setFindByIdResult: (result: PermissionGroup | null) => void
  _setFindByIdWithPermissionsResult: (result: PermissionGroupWithPermissions | null) => void
  _setFindByNameResult: (result: PermissionGroup | null) => void
  _setFindAllResult: (result: PermissionGroup[]) => void
  _setCreateResult: (result: PermissionGroup) => void
  _setUpdateResult: (result: PermissionGroup | null) => void
  _setDeleteResult: (result: boolean) => void
  _setPermissionIdsResult: (result: number[]) => void
  _setTxFindByIdResult: (result: PermissionGroup | null) => void
  _setTxFindByIdsResult: (result: PermissionGroup[]) => void
  _setTxFindByIdWithPermissionsResult: (result: PermissionGroupWithPermissions | null) => void
  _setTxFindByNameResult: (result: PermissionGroup | null) => void
  _setTxCreateResult: (result: PermissionGroup) => void
  _setTxUpdateResult: (result: PermissionGroup | null) => void
  _setTxDeleteResult: (result: boolean) => void
  _setGroupIdsByPermissionIdResult: (result: number[]) => void
} {
  let findByIdResult: PermissionGroup | null = null
  let findByIdWithPermissionsResult: PermissionGroupWithPermissions | null = null
  let findByNameResult: PermissionGroup | null = null
  let findAllResult: PermissionGroup[] = []
  let createResult: PermissionGroup | null = null
  let updateResult: PermissionGroup | null = null
  let deleteResult = false
  let permissionIdsResult: number[] = []
  let txFindByIdResult: PermissionGroup | null = null
  let txFindByIdsResult: PermissionGroup[] = []
  let txFindByIdWithPermissionsResult: PermissionGroupWithPermissions | null = null
  let txFindByNameResult: PermissionGroup | null = null
  let txCreateResult: PermissionGroup | null = null
  let txUpdateResult: PermissionGroup | null = null
  let txDeleteResult = false
  let groupIdsByPermissionIdResult: number[] = []

  const mockRepo: PermissionGroupRepository = {
    findById: mock(async (_id: number) => findByIdResult),
    findByIdWithPermissions: mock(async (_id: number) => findByIdWithPermissionsResult),
    findByName: mock(async (_name: string) => findByNameResult),
    findAll: mock(
      async (_options?: { limit?: number; offset?: number; activeOnly?: boolean }) => findAllResult
    ),
    create: mock(async (_input: CreatePermissionGroupInput) => createResult!),
    update: mock(async (_id: number, _input: UpdatePermissionGroupInput) => updateResult),
    delete: mock(async (_id: number) => deleteResult),

    getPermissionIds: mock(async (_groupId: number) => permissionIdsResult),
    addPermissions: mock(async (_groupId: number, _permissionIds: number[]) => {}),
    removePermissions: mock(async (_groupId: number, _permissionIds: number[]) => {}),

    txFindById: mock(async (_ctx: TransactionContext, _id: number) => txFindByIdResult),
    txFindByIds: mock(async (_ctx: TransactionContext, _ids: number[]) => txFindByIdsResult),
    txFindByIdWithPermissions: mock(
      async (_ctx: TransactionContext, _id: number) => txFindByIdWithPermissionsResult
    ),
    txFindByName: mock(async (_ctx: TransactionContext, _name: string) => txFindByNameResult),
    txCreate: mock(
      async (_ctx: TransactionContext, _input: CreatePermissionGroupInput) => txCreateResult!
    ),
    txUpdate: mock(
      async (_ctx: TransactionContext, _id: number, _input: UpdatePermissionGroupInput) =>
        txUpdateResult
    ),
    txDelete: mock(async (_ctx: TransactionContext, _id: number) => txDeleteResult),
    txSetPermissions: mock(
      async (_ctx: TransactionContext, _groupId: number, _permissionIds: number[]) => {}
    ),

    getGroupIdsByPermissionId: mock(async (_permissionId: number) => groupIdsByPermissionIdResult),
    txGetGroupIdsByPermissionId: mock(
      async (_ctx: TransactionContext, _permissionId: number) => groupIdsByPermissionIdResult
    ),
  }

  return {
    ...mockRepo,
    _reset: () => {
      findByIdResult = null
      findByIdWithPermissionsResult = null
      findByNameResult = null
      findAllResult = []
      createResult = null
      updateResult = null
      deleteResult = false
      permissionIdsResult = []
      txFindByIdResult = null
      txFindByIdsResult = []
      txFindByIdWithPermissionsResult = null
      txFindByNameResult = null
      txCreateResult = null
      txUpdateResult = null
      txDeleteResult = false
      groupIdsByPermissionIdResult = []
      for (const fn of Object.values(mockRepo)) {
        if (typeof fn === 'function') {
          ;(fn as ReturnType<typeof mock>).mockClear()
        }
      }
    },
    _setFindByIdResult: (result: PermissionGroup | null) => {
      findByIdResult = result
    },
    _setFindByIdWithPermissionsResult: (result: PermissionGroupWithPermissions | null) => {
      findByIdWithPermissionsResult = result
    },
    _setFindByNameResult: (result: PermissionGroup | null) => {
      findByNameResult = result
    },
    _setFindAllResult: (result: PermissionGroup[]) => {
      findAllResult = result
    },
    _setCreateResult: (result: PermissionGroup) => {
      createResult = result
    },
    _setUpdateResult: (result: PermissionGroup | null) => {
      updateResult = result
    },
    _setDeleteResult: (result: boolean) => {
      deleteResult = result
    },
    _setPermissionIdsResult: (result: number[]) => {
      permissionIdsResult = result
    },
    _setTxFindByIdResult: (result: PermissionGroup | null) => {
      txFindByIdResult = result
    },
    _setTxFindByIdsResult: (result: PermissionGroup[]) => {
      txFindByIdsResult = result
    },
    _setTxFindByIdWithPermissionsResult: (result: PermissionGroupWithPermissions | null) => {
      txFindByIdWithPermissionsResult = result
    },
    _setTxFindByNameResult: (result: PermissionGroup | null) => {
      txFindByNameResult = result
    },
    _setTxCreateResult: (result: PermissionGroup) => {
      txCreateResult = result
    },
    _setTxUpdateResult: (result: PermissionGroup | null) => {
      txUpdateResult = result
    },
    _setTxDeleteResult: (result: boolean) => {
      txDeleteResult = result
    },
    _setGroupIdsByPermissionIdResult: (result: number[]) => {
      groupIdsByPermissionIdResult = result
    },
  }
}
