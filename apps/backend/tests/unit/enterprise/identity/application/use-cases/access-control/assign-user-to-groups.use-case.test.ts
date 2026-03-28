import { beforeEach, describe, expect, it } from 'bun:test'
import { AssignUserToGroupsUseCase } from '@/enterprise/identity/application/use-cases/access-control/assign-user-to-groups.use-case'
import { PermissionGroupsNotFoundError } from '@/enterprise/identity/domain/errors/permission-group.errors'
import { UserNotFoundError } from '@/enterprise/identity/domain/errors/user.errors'
import {
  createPermissionGroup,
  createPermissionGroups,
  resetPermissionGroupFactory,
} from '../../../../../factories/permission-group.factory'
import { createUser, resetUserFactory } from '../../../../../factories/user.factory'
import { createMockPermissionCacheInvalidator } from '../../../../../mocks/permission-cache-invalidator.mock'
import { createMockPermissionGroupRepository } from '../../../../../mocks/permission-group.repository.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'
import { createMockUserRepository } from '../../../../../mocks/user.repository.mock'

describe('AssignUserToGroupsUseCase', () => {
  let useCase: AssignUserToGroupsUseCase
  let mockUserRepo: ReturnType<typeof createMockUserRepository>
  let mockGroupRepo: ReturnType<typeof createMockPermissionGroupRepository>
  let mockUow: ReturnType<typeof createMockUnitOfWork>
  let mockCacheInvalidator: ReturnType<typeof createMockPermissionCacheInvalidator>

  beforeEach(() => {
    resetUserFactory()
    resetPermissionGroupFactory()
    mockUserRepo = createMockUserRepository()
    mockGroupRepo = createMockPermissionGroupRepository()
    mockUow = createMockUnitOfWork()
    mockCacheInvalidator = createMockPermissionCacheInvalidator()
    useCase = new AssignUserToGroupsUseCase(
      mockUserRepo,
      mockGroupRepo,
      mockUow,
      mockCacheInvalidator
    )
  })

  describe('execute', () => {
    it('should assign groups to user successfully', async () => {
      const user = createUser({ id: 'user-1' })
      const groups = createPermissionGroups(2)
      mockUserRepo._setTxFindByIdResult(user)
      mockGroupRepo._setTxFindByIdsResult(groups)
      mockUserRepo._setUserGroupsResult(groups)

      const result = await useCase.execute({ userId: 'user-1', groupIds: [1, 2] })

      expect(result.userId).toBe('user-1')
      expect(result.groups).toHaveLength(2)
      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockUserRepo.txSetUserGroups).toHaveBeenCalledTimes(1)
      expect(mockUserRepo.txGetUserGroups).toHaveBeenCalledTimes(1)
    })

    it('should throw UserNotFoundError when user does not exist', async () => {
      mockUserRepo._setTxFindByIdResult(null)

      await expect(useCase.execute({ userId: 'non-existent', groupIds: [1] })).rejects.toThrow(
        UserNotFoundError
      )

      expect(mockGroupRepo.txFindByIds).not.toHaveBeenCalled()
      expect(mockUserRepo.txSetUserGroups).not.toHaveBeenCalled()
    })

    it('should throw PermissionGroupsNotFoundError when some groups do not exist', async () => {
      const user = createUser({ id: 'user-1' })
      mockUserRepo._setTxFindByIdResult(user)
      // Only group 1 found, group 2 and 3 missing
      const foundGroup = createPermissionGroup({ id: 1 })
      mockGroupRepo._setTxFindByIdsResult([foundGroup])

      await expect(useCase.execute({ userId: 'user-1', groupIds: [1, 2, 3] })).rejects.toThrow(
        PermissionGroupsNotFoundError
      )

      expect(mockUserRepo.txSetUserGroups).not.toHaveBeenCalled()
    })

    it('should handle empty groupIds (remove all groups)', async () => {
      const user = createUser({ id: 'user-1' })
      mockUserRepo._setTxFindByIdResult(user)
      mockUserRepo._setUserGroupsResult([])

      const result = await useCase.execute({ userId: 'user-1', groupIds: [] })

      expect(result.groups).toHaveLength(0)
      expect(mockGroupRepo.txFindByIds).not.toHaveBeenCalled()
      expect(mockUserRepo.txSetUserGroups).toHaveBeenCalledTimes(1)
    })

    it('should invalidate permission cache for the user', async () => {
      const user = createUser({ id: 'user-1' })
      const groups = createPermissionGroups(1)
      mockUserRepo._setTxFindByIdResult(user)
      mockGroupRepo._setTxFindByIdsResult(groups)
      mockUserRepo._setUserGroupsResult(groups)

      await useCase.execute({ userId: 'user-1', groupIds: [1] })

      expect(mockCacheInvalidator.invalidateByUserId).toHaveBeenCalledWith('user-1')
    })

    it('should use transaction for the entire operation', async () => {
      const user = createUser({ id: 'user-1' })
      mockUserRepo._setTxFindByIdResult(user)
      mockUserRepo._setUserGroupsResult([])

      await useCase.execute({ userId: 'user-1', groupIds: [] })

      expect(mockUow._getTransactionCount()).toBe(1)
    })
  })
})
