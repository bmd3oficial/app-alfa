import { beforeEach, describe, expect, it } from 'bun:test'
import { SetGroupPermissionsUseCase } from '@/enterprise/identity/application/use-cases/permissions/set-group-permissions.use-case'
import {
  PermissionGroupNotFoundError,
  PermissionsNotFoundError,
} from '@/enterprise/identity/domain/errors/permission-group.errors'
import {
  createPermission,
  createPermissions,
  resetPermissionFactory,
} from '../../../../../factories/permission.factory'
import {
  createPermissionGroup,
  createPermissionGroupWithPermissions,
  resetPermissionGroupFactory,
} from '../../../../../factories/permission-group.factory'
import { resetUserFactory } from '../../../../../factories/user.factory'
import { createMockPermissionRepository } from '../../../../../mocks/permission.repository.mock'
import { createMockPermissionCacheInvalidator } from '../../../../../mocks/permission-cache-invalidator.mock'
import { createMockPermissionGroupRepository } from '../../../../../mocks/permission-group.repository.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'
import { createMockUserRepository } from '../../../../../mocks/user.repository.mock'

describe('SetGroupPermissionsUseCase', () => {
  let useCase: SetGroupPermissionsUseCase
  let mockGroupRepo: ReturnType<typeof createMockPermissionGroupRepository>
  let mockPermRepo: ReturnType<typeof createMockPermissionRepository>
  let mockUserRepo: ReturnType<typeof createMockUserRepository>
  let mockUow: ReturnType<typeof createMockUnitOfWork>
  let mockCacheInvalidator: ReturnType<typeof createMockPermissionCacheInvalidator>

  beforeEach(() => {
    resetPermissionGroupFactory()
    resetPermissionFactory()
    resetUserFactory()
    mockGroupRepo = createMockPermissionGroupRepository()
    mockPermRepo = createMockPermissionRepository()
    mockUserRepo = createMockUserRepository()
    mockUow = createMockUnitOfWork()
    mockCacheInvalidator = createMockPermissionCacheInvalidator()
    useCase = new SetGroupPermissionsUseCase(
      mockGroupRepo,
      mockPermRepo,
      mockUserRepo,
      mockUow,
      mockCacheInvalidator
    )
  })

  describe('execute', () => {
    it('should set permissions on a group successfully', async () => {
      const group = createPermissionGroup({ id: 1 })
      const permissions = createPermissions(2)
      const updatedGroup = createPermissionGroupWithPermissions({ id: 1, permissions })
      mockGroupRepo._setTxFindByIdResult(group)
      mockPermRepo._setTxFindByIdsResult(permissions)
      mockUserRepo._setUserIdsByGroupIdResult(['user-1'])
      mockGroupRepo._setTxFindByIdWithPermissionsResult(updatedGroup)

      const result = await useCase.execute({ groupId: 1, permissionIds: [1, 2] })

      expect(result.permissions).toHaveLength(2)
      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockGroupRepo.txSetPermissions).toHaveBeenCalledTimes(1)
    })

    it('should throw PermissionGroupNotFoundError when group does not exist', async () => {
      mockGroupRepo._setTxFindByIdResult(null)

      await expect(useCase.execute({ groupId: 999, permissionIds: [1] })).rejects.toThrow(
        PermissionGroupNotFoundError
      )

      expect(mockGroupRepo.txSetPermissions).not.toHaveBeenCalled()
    })

    it('should throw PermissionsNotFoundError when some permissions do not exist', async () => {
      const group = createPermissionGroup({ id: 1 })
      mockGroupRepo._setTxFindByIdResult(group)
      // Only permission 1 found, 2 and 3 missing
      const foundPerm = createPermission({ id: 1 })
      mockPermRepo._setTxFindByIdsResult([foundPerm])

      await expect(useCase.execute({ groupId: 1, permissionIds: [1, 2, 3] })).rejects.toThrow(
        PermissionsNotFoundError
      )

      expect(mockGroupRepo.txSetPermissions).not.toHaveBeenCalled()
    })

    it('should handle empty permissionIds (clear all permissions)', async () => {
      const group = createPermissionGroup({ id: 1 })
      const updatedGroup = createPermissionGroupWithPermissions({ id: 1, permissions: [] })
      mockGroupRepo._setTxFindByIdResult(group)
      mockUserRepo._setUserIdsByGroupIdResult([])
      mockGroupRepo._setTxFindByIdWithPermissionsResult(updatedGroup)

      const result = await useCase.execute({ groupId: 1, permissionIds: [] })

      expect(result.permissions).toHaveLength(0)
      // No permission validation when empty
      expect(mockPermRepo.txFindByIds).not.toHaveBeenCalled()
      expect(mockGroupRepo.txSetPermissions).toHaveBeenCalledTimes(1)
    })

    it('should invalidate cache for all users in the group', async () => {
      const group = createPermissionGroup({ id: 1 })
      const permissions = createPermissions(1)
      const updatedGroup = createPermissionGroupWithPermissions({ id: 1, permissions })
      mockGroupRepo._setTxFindByIdResult(group)
      mockPermRepo._setTxFindByIdsResult(permissions)
      mockUserRepo._setUserIdsByGroupIdResult(['user-a', 'user-b'])
      mockGroupRepo._setTxFindByIdWithPermissionsResult(updatedGroup)

      await useCase.execute({ groupId: 1, permissionIds: [1] })

      const invalidated = mockCacheInvalidator._getInvalidatedUserIds()
      expect(invalidated).toEqual(['user-a', 'user-b'])
    })

    it('should not invalidate cache when no users are in the group', async () => {
      const group = createPermissionGroup({ id: 1 })
      const permissions = createPermissions(1)
      const updatedGroup = createPermissionGroupWithPermissions({ id: 1, permissions })
      mockGroupRepo._setTxFindByIdResult(group)
      mockPermRepo._setTxFindByIdsResult(permissions)
      mockUserRepo._setUserIdsByGroupIdResult([])
      mockGroupRepo._setTxFindByIdWithPermissionsResult(updatedGroup)

      await useCase.execute({ groupId: 1, permissionIds: [1] })

      expect(mockCacheInvalidator.invalidateByUserId).not.toHaveBeenCalled()
    })
  })
})
