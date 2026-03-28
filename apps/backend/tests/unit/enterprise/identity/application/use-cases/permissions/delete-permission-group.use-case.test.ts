import { beforeEach, describe, expect, it } from 'bun:test'
import { DeletePermissionGroupUseCase } from '@/enterprise/identity/application/use-cases/permissions/delete-permission-group.use-case'
import { PermissionGroupNotFoundError } from '@/enterprise/identity/domain/errors/permission-group.errors'
import {
  createPermissionGroup,
  resetPermissionGroupFactory,
} from '../../../../../factories/permission-group.factory'
import { resetUserFactory } from '../../../../../factories/user.factory'
import { createMockPermissionCacheInvalidator } from '../../../../../mocks/permission-cache-invalidator.mock'
import { createMockPermissionGroupRepository } from '../../../../../mocks/permission-group.repository.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'
import { createMockUserRepository } from '../../../../../mocks/user.repository.mock'

describe('DeletePermissionGroupUseCase', () => {
  let useCase: DeletePermissionGroupUseCase
  let mockGroupRepo: ReturnType<typeof createMockPermissionGroupRepository>
  let mockUserRepo: ReturnType<typeof createMockUserRepository>
  let mockUow: ReturnType<typeof createMockUnitOfWork>
  let mockCacheInvalidator: ReturnType<typeof createMockPermissionCacheInvalidator>

  beforeEach(() => {
    resetPermissionGroupFactory()
    resetUserFactory()
    mockGroupRepo = createMockPermissionGroupRepository()
    mockUserRepo = createMockUserRepository()
    mockUow = createMockUnitOfWork()
    mockCacheInvalidator = createMockPermissionCacheInvalidator()
    useCase = new DeletePermissionGroupUseCase(
      mockGroupRepo,
      mockUserRepo,
      mockUow,
      mockCacheInvalidator
    )
  })

  describe('execute', () => {
    it('should delete a permission group successfully', async () => {
      const group = createPermissionGroup({ id: 1 })
      mockGroupRepo._setTxFindByIdResult(group)
      mockUserRepo._setUserIdsByGroupIdResult([])
      mockGroupRepo._setTxDeleteResult(true)

      const result = await useCase.execute({ groupId: 1 })

      expect(result.deleted).toBe(true)
      expect(result.groupId).toBe(1)
      expect(mockUow._getTransactionCount()).toBe(1)
    })

    it('should throw PermissionGroupNotFoundError when group does not exist', async () => {
      mockGroupRepo._setTxFindByIdResult(null)

      await expect(useCase.execute({ groupId: 999 })).rejects.toThrow(PermissionGroupNotFoundError)

      expect(mockGroupRepo.txDelete).not.toHaveBeenCalled()
    })

    it('should invalidate cache for all users that were in the deleted group', async () => {
      const group = createPermissionGroup({ id: 1 })
      mockGroupRepo._setTxFindByIdResult(group)
      mockUserRepo._setUserIdsByGroupIdResult(['user-1', 'user-2', 'user-3'])
      mockGroupRepo._setTxDeleteResult(true)

      await useCase.execute({ groupId: 1 })

      const invalidated = mockCacheInvalidator._getInvalidatedUserIds()
      expect(invalidated).toEqual(['user-1', 'user-2', 'user-3'])
    })

    it('should not invalidate cache when no users were in the group', async () => {
      const group = createPermissionGroup({ id: 1 })
      mockGroupRepo._setTxFindByIdResult(group)
      mockUserRepo._setUserIdsByGroupIdResult([])
      mockGroupRepo._setTxDeleteResult(true)

      await useCase.execute({ groupId: 1 })

      expect(mockCacheInvalidator.invalidateByUserId).not.toHaveBeenCalled()
    })

    it('should fetch user IDs before deletion (for cache invalidation)', async () => {
      const group = createPermissionGroup({ id: 1 })
      mockGroupRepo._setTxFindByIdResult(group)
      mockUserRepo._setUserIdsByGroupIdResult(['user-1'])
      mockGroupRepo._setTxDeleteResult(true)

      await useCase.execute({ groupId: 1 })

      // Verify txGetUserIdsByGroupId was called (before deletion)
      expect(mockUserRepo.txGetUserIdsByGroupId).toHaveBeenCalledTimes(1)
      expect(mockGroupRepo.txDelete).toHaveBeenCalledTimes(1)
    })
  })
})
