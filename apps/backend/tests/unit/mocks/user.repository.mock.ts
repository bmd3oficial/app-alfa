import { mock } from 'bun:test'
import type { PermissionGroup } from '@/enterprise/users/domain/permission-group.entity'
import type {
  CreateUserInput,
  UpdateUserInput,
  User,
  UserRepository,
  UserWithPermissions,
} from '@/enterprise/users/domain/user.repository'
import type { TransactionContext } from '@/shared/domain/unit-of-work'

export function createMockUserRepository(): UserRepository & {
  _reset: () => void
  _setFindByIdResult: (user: User | null) => void
  _setFindByEmailResult: (user: User | null) => void
  _setFindAllResult: (users: User[]) => void
  _setCreateResult: (user: User) => void
  _setUpdateResult: (user: User | null) => void
  _setDeleteResult: (success: boolean) => void
  _setTxFindByIdResult: (user: User | null) => void
  _setTxFindByEmailResult: (user: User | null) => void
  _setTxCreateResult: (user: User) => void
  _setTxUpdateResult: (user: User | null) => void
  _setTxUpdateThrow: (error: Error) => void
  _setTxDeleteResult: (success: boolean) => void
  _setUserGroupsResult: (groups: PermissionGroup[]) => void
  _setFindByIdWithPermissionsResult: (user: UserWithPermissions | null) => void
  _setTxRemoveUserFromGroupResult: (removed: boolean) => void
  _setUserIdsByGroupIdResult: (ids: string[]) => void
  _setUserIdsByGroupIdsResult: (ids: string[]) => void
} {
  let findByIdResult: User | null = null
  let findByEmailResult: User | null = null
  let findAllResult: User[] = []
  let createResult: User | null = null
  let updateResult: User | null = null
  let deleteResult = false

  let txFindByIdResult: User | null = null
  let txFindByEmailResult: User | null = null
  let txCreateResult: User | null = null
  let txUpdateResult: User | null = null
  let txUpdateError: Error | null = null
  let txDeleteResult = false

  let userGroupsResult: PermissionGroup[] = []
  let findByIdWithPermissionsResult: UserWithPermissions | null = null
  let txRemoveUserFromGroupResult = false
  let userIdsByGroupIdResult: string[] = []
  let userIdsByGroupIdsResult: string[] = []

  const mockRepo: UserRepository = {
    findById: mock(async (_id: string) => findByIdResult),
    findByEmail: mock(async (_email: string) => findByEmailResult),
    findAll: mock(async (_options?: { limit?: number; offset?: number }) => findAllResult),
    create: mock(async (_input: CreateUserInput) => {
      if (!createResult) throw new Error('createResult not set in mock')
      return createResult
    }),
    update: mock(async (_id: string, _input: UpdateUserInput) => updateResult),
    delete: mock(async (_id: string) => deleteResult),

    findByIds: mock(async (_ids: string[]) => findAllResult),
    deleteByIds: mock(async (_ids: string[]) => 0),

    txFindById: mock(async (_ctx: TransactionContext, _id: string) => txFindByIdResult),
    txFindByEmail: mock(async (_ctx: TransactionContext, _email: string) => txFindByEmailResult),
    txCreate: mock(async (_ctx: TransactionContext, _input: CreateUserInput) => {
      if (!txCreateResult) throw new Error('txCreateResult not set in mock')
      return txCreateResult
    }),
    txUpdate: mock(async (_ctx: TransactionContext, _id: string, _input: UpdateUserInput) => {
      if (txUpdateError) throw txUpdateError
      return txUpdateResult
    }),
    txDelete: mock(async (_ctx: TransactionContext, _id: string) => txDeleteResult),
    txFindByIds: mock(async (_ctx: TransactionContext, _ids: string[]) => []),
    txDeleteByIds: mock(async (_ctx: TransactionContext, _ids: string[]) => 0),

    getUserGroups: mock(async (_userId: string) => userGroupsResult),
    setUserGroups: mock(async (_userId: string, _groupIds: number[]) => {}),
    addUserToGroup: mock(async (_userId: string, _groupId: number) => {}),
    removeUserFromGroup: mock(async (_userId: string, _groupId: number) => false),

    txGetUserGroups: mock(async (_ctx: TransactionContext, _userId: string) => userGroupsResult),
    txSetUserGroups: mock(
      async (_ctx: TransactionContext, _userId: string, _groupIds: number[]) => {}
    ),
    txRemoveUserFromGroup: mock(
      async (_ctx: TransactionContext, _userId: string, _groupId: number) =>
        txRemoveUserFromGroupResult
    ),

    findByIdWithPermissions: mock(async (_id: string) => findByIdWithPermissionsResult),

    getUserIdsByGroupId: mock(async (_groupId: number) => userIdsByGroupIdResult),
    txGetUserIdsByGroupId: mock(
      async (_ctx: TransactionContext, _groupId: number) => userIdsByGroupIdResult
    ),
    getUserIdsByGroupIds: mock(async (_groupIds: number[]) => userIdsByGroupIdsResult),
    txGetUserIdsByGroupIds: mock(
      async (_ctx: TransactionContext, _groupIds: number[]) => userIdsByGroupIdsResult
    ),
  }

  return {
    ...mockRepo,
    _reset: () => {
      findByIdResult = null
      findByEmailResult = null
      findAllResult = []
      createResult = null
      updateResult = null
      deleteResult = false
      txFindByIdResult = null
      txFindByEmailResult = null
      txCreateResult = null
      txUpdateResult = null
      txUpdateError = null
      txDeleteResult = false
      userGroupsResult = []
      findByIdWithPermissionsResult = null
      txRemoveUserFromGroupResult = false
      userIdsByGroupIdResult = []
      userIdsByGroupIdsResult = []

      Object.values(mockRepo).forEach((method) => {
        if (typeof method === 'function' && 'mockClear' in method) {
          ;(method as ReturnType<typeof mock>).mockClear()
        }
      })
    },
    _setFindByIdResult: (user: User | null) => {
      findByIdResult = user
    },
    _setFindByEmailResult: (user: User | null) => {
      findByEmailResult = user
    },
    _setFindAllResult: (users: User[]) => {
      findAllResult = users
    },
    _setCreateResult: (user: User) => {
      createResult = user
    },
    _setUpdateResult: (user: User | null) => {
      updateResult = user
    },
    _setDeleteResult: (success: boolean) => {
      deleteResult = success
    },
    _setTxFindByIdResult: (user: User | null) => {
      txFindByIdResult = user
    },
    _setTxFindByEmailResult: (user: User | null) => {
      txFindByEmailResult = user
    },
    _setTxCreateResult: (user: User) => {
      txCreateResult = user
    },
    _setTxUpdateResult: (user: User | null) => {
      txUpdateResult = user
      txUpdateError = null
    },
    _setTxUpdateThrow: (error: Error) => {
      txUpdateError = error
      txUpdateResult = null
    },
    _setTxDeleteResult: (success: boolean) => {
      txDeleteResult = success
    },
    _setUserGroupsResult: (groups: PermissionGroup[]) => {
      userGroupsResult = groups
    },
    _setFindByIdWithPermissionsResult: (user: UserWithPermissions | null) => {
      findByIdWithPermissionsResult = user
    },
    _setTxRemoveUserFromGroupResult: (removed: boolean) => {
      txRemoveUserFromGroupResult = removed
    },
    _setUserIdsByGroupIdResult: (ids: string[]) => {
      userIdsByGroupIdResult = ids
    },
    _setUserIdsByGroupIdsResult: (ids: string[]) => {
      userIdsByGroupIdsResult = ids
    },
  }
}
