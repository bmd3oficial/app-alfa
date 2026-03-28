import { beforeEach, describe, expect, it } from 'bun:test'
import { UpdatePermissionUseCase } from '@/enterprise/identity/application/use-cases/permissions/update-permission.use-case'
import {
  PermissionCodeAlreadyExistsError,
  PermissionNotFoundError,
} from '@/enterprise/identity/domain/errors/permission-group.errors'
import {
  createPermission,
  resetPermissionFactory,
} from '../../../../../factories/permission.factory'
import { resetUserFactory } from '../../../../../factories/user.factory'
import { createMockPermissionRepository } from '../../../../../mocks/permission.repository.mock'
import { createMockPermissionCacheInvalidator } from '../../../../../mocks/permission-cache-invalidator.mock'
import { createMockPermissionGroupRepository } from '../../../../../mocks/permission-group.repository.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'
import { createMockUserRepository } from '../../../../../mocks/user.repository.mock'

describe('UpdatePermissionUseCase', () => {
  let useCase: UpdatePermissionUseCase
  let mockPermRepo: ReturnType<typeof createMockPermissionRepository>
  let mockGroupRepo: ReturnType<typeof createMockPermissionGroupRepository>
  let mockUserRepo: ReturnType<typeof createMockUserRepository>
  let mockUow: ReturnType<typeof createMockUnitOfWork>
  let mockCacheInvalidator: ReturnType<typeof createMockPermissionCacheInvalidator>

  beforeEach(() => {
    resetPermissionFactory()
    resetUserFactory()
    mockPermRepo = createMockPermissionRepository()
    mockGroupRepo = createMockPermissionGroupRepository()
    mockUserRepo = createMockUserRepository()
    mockUow = createMockUnitOfWork()
    mockCacheInvalidator = createMockPermissionCacheInvalidator()
    useCase = new UpdatePermissionUseCase(
      mockPermRepo,
      mockGroupRepo,
      mockUserRepo,
      mockUow,
      mockCacheInvalidator
    )
  })

  describe('execute', () => {
    it('should update permission name successfully', async () => {
      const existing = createPermission({
        id: 1,
        code: 'view_users',
        name: 'View Users',
        module: 'users',
      })
      const updated = createPermission({
        id: 1,
        code: 'view_users',
        name: 'View All Users',
        module: 'users',
      })
      mockPermRepo._setFindByIdResult(existing)
      mockPermRepo._setTxUpdateResult(updated)
      mockGroupRepo._setGroupIdsByPermissionIdResult([])

      const result = await useCase.execute({ id: 1, data: { name: 'View All Users' } })

      expect(result.name).toBe('View All Users')
      expect(mockUow._getTransactionCount()).toBe(1)
      // Code didn't change, no uniqueness check needed
      expect(mockPermRepo.txFindByCode).not.toHaveBeenCalled()
    })

    it('should update permission code with uniqueness check', async () => {
      const existing = createPermission({ id: 1, code: 'view_users' })
      const updated = createPermission({ id: 1, code: 'list_users' })
      mockPermRepo._setFindByIdResult(existing)
      mockPermRepo._setTxFindByCodeResult(null) // No conflict
      mockPermRepo._setTxUpdateResult(updated)
      mockGroupRepo._setGroupIdsByPermissionIdResult([])

      const result = await useCase.execute({ id: 1, data: { code: 'list_users' } })

      expect(result.code).toBe('list_users')
      expect(mockPermRepo.txFindByCode).toHaveBeenCalledTimes(1)
    })

    it('should throw PermissionNotFoundError when permission does not exist', async () => {
      mockPermRepo._setFindByIdResult(null)

      await expect(useCase.execute({ id: 999, data: { name: 'New Name' } })).rejects.toThrow(
        PermissionNotFoundError
      )

      expect(mockPermRepo.txUpdate).not.toHaveBeenCalled()
    })

    it('should throw PermissionCodeAlreadyExistsError when new code conflicts', async () => {
      const existing = createPermission({ id: 1, code: 'view_users' })
      const conflicting = createPermission({ id: 2, code: 'edit_users' })
      mockPermRepo._setFindByIdResult(existing)
      mockPermRepo._setTxFindByCodeResult(conflicting)

      await expect(useCase.execute({ id: 1, data: { code: 'edit_users' } })).rejects.toThrow(
        PermissionCodeAlreadyExistsError
      )

      expect(mockPermRepo.txUpdate).not.toHaveBeenCalled()
    })

    it('should throw PermissionNotFoundError when txUpdate returns null', async () => {
      const existing = createPermission({ id: 1, code: 'view_users' })
      mockPermRepo._setFindByIdResult(existing)
      mockPermRepo._setTxUpdateResult(null)

      await expect(useCase.execute({ id: 1, data: { name: 'Updated' } })).rejects.toThrow(
        PermissionNotFoundError
      )
    })

    it('should invalidate cache for all affected users when permission is in groups', async () => {
      const existing = createPermission({ id: 1, code: 'view_users' })
      const updated = createPermission({ id: 1, code: 'view_users', name: 'Updated' })
      mockPermRepo._setFindByIdResult(existing)
      mockPermRepo._setTxUpdateResult(updated)
      mockGroupRepo._setGroupIdsByPermissionIdResult([10, 20])
      mockUserRepo._setUserIdsByGroupIdsResult(['user-a', 'user-b', 'user-c'])

      await useCase.execute({ id: 1, data: { name: 'Updated' } })

      const invalidated = mockCacheInvalidator._getInvalidatedUserIds()
      expect(invalidated).toEqual(['user-a', 'user-b', 'user-c'])
    })

    it('should not invalidate cache when permission is not in any group', async () => {
      const existing = createPermission({ id: 1, code: 'view_users' })
      const updated = createPermission({ id: 1, code: 'view_users', name: 'Updated' })
      mockPermRepo._setFindByIdResult(existing)
      mockPermRepo._setTxUpdateResult(updated)
      mockGroupRepo._setGroupIdsByPermissionIdResult([])

      await useCase.execute({ id: 1, data: { name: 'Updated' } })

      expect(mockCacheInvalidator.invalidateByUserId).not.toHaveBeenCalled()
    })

    it('should skip code uniqueness check when code is not being changed', async () => {
      const existing = createPermission({ id: 1, code: 'view_users' })
      const updated = createPermission({ id: 1, code: 'view_users', name: 'Updated' })
      mockPermRepo._setFindByIdResult(existing)
      mockPermRepo._setTxUpdateResult(updated)
      mockGroupRepo._setGroupIdsByPermissionIdResult([])

      await useCase.execute({ id: 1, data: { code: 'view_users' } })

      // Same code - no uniqueness check
      expect(mockPermRepo.txFindByCode).not.toHaveBeenCalled()
    })
  })
})
