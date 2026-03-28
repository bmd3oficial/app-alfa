import { beforeEach, describe, expect, it } from 'bun:test'
import { UpdatePermissionGroupUseCase } from '@/enterprise/identity/application/use-cases/permissions/update-permission-group.use-case'
import {
  PermissionGroupNameAlreadyExistsError,
  PermissionGroupNotFoundError,
} from '@/enterprise/identity/domain/errors/permission-group.errors'
import {
  createPermissionGroup,
  resetPermissionGroupFactory,
} from '../../../../../factories/permission-group.factory'
import { resetUserFactory } from '../../../../../factories/user.factory'
import { createMockPermissionCacheInvalidator } from '../../../../../mocks/permission-cache-invalidator.mock'
import { createMockPermissionGroupRepository } from '../../../../../mocks/permission-group.repository.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'
import { createMockUserRepository } from '../../../../../mocks/user.repository.mock'

describe('UpdatePermissionGroupUseCase', () => {
  let useCase: UpdatePermissionGroupUseCase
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
    useCase = new UpdatePermissionGroupUseCase(
      mockGroupRepo,
      mockUserRepo,
      mockUow,
      mockCacheInvalidator
    )
  })

  describe('execute', () => {
    it('should update permission group name successfully', async () => {
      const existing = createPermissionGroup({ id: 1, name: 'Old Name' })
      const updated = createPermissionGroup({ id: 1, name: 'New Name' })
      mockGroupRepo._setTxFindByIdResult(existing)
      mockGroupRepo._setTxFindByNameResult(null) // No name conflict
      mockGroupRepo._setTxUpdateResult(updated)
      mockUserRepo._setUserIdsByGroupIdResult([])

      const result = await useCase.execute({ groupId: 1, data: { name: 'New Name' } })

      expect(result.name).toBe('New Name')
      expect(mockUow._getTransactionCount()).toBe(1)
    })

    it('should throw PermissionGroupNotFoundError when group does not exist', async () => {
      mockGroupRepo._setTxFindByIdResult(null)

      await expect(useCase.execute({ groupId: 999, data: { name: 'New Name' } })).rejects.toThrow(
        PermissionGroupNotFoundError
      )

      expect(mockGroupRepo.txUpdate).not.toHaveBeenCalled()
    })

    it('should throw PermissionGroupNameAlreadyExistsError when name conflicts', async () => {
      const existing = createPermissionGroup({ id: 1, name: 'Old Name' })
      const conflicting = createPermissionGroup({ id: 2, name: 'Taken Name' })
      mockGroupRepo._setTxFindByIdResult(existing)
      mockGroupRepo._setTxFindByNameResult(conflicting)

      await expect(useCase.execute({ groupId: 1, data: { name: 'Taken Name' } })).rejects.toThrow(
        PermissionGroupNameAlreadyExistsError
      )

      expect(mockGroupRepo.txUpdate).not.toHaveBeenCalled()
    })

    it('should skip name uniqueness check when name is not changing', async () => {
      const existing = createPermissionGroup({ id: 1, name: 'Same Name' })
      const updated = createPermissionGroup({
        id: 1,
        name: 'Same Name',
        description: 'Updated desc',
      })
      mockGroupRepo._setTxFindByIdResult(existing)
      mockGroupRepo._setTxUpdateResult(updated)
      mockUserRepo._setUserIdsByGroupIdResult([])

      const result = await useCase.execute({
        groupId: 1,
        data: { name: 'Same Name', description: 'Updated desc' },
      })

      expect(result.description).toBe('Updated desc')
      // Name didn't change, no uniqueness check
      expect(mockGroupRepo.txFindByName).not.toHaveBeenCalled()
    })

    it('should skip name uniqueness check when name is not provided', async () => {
      const existing = createPermissionGroup({ id: 1, name: 'Group' })
      const updated = createPermissionGroup({ id: 1, name: 'Group', active: false })
      mockGroupRepo._setTxFindByIdResult(existing)
      mockGroupRepo._setTxUpdateResult(updated)
      mockUserRepo._setUserIdsByGroupIdResult([])

      const result = await useCase.execute({ groupId: 1, data: { active: false } })

      expect(result.active).toBe(false)
      expect(mockGroupRepo.txFindByName).not.toHaveBeenCalled()
    })

    it('should throw PermissionGroupNotFoundError when txUpdate returns null', async () => {
      const existing = createPermissionGroup({ id: 1, name: 'Group' })
      mockGroupRepo._setTxFindByIdResult(existing)
      mockGroupRepo._setTxUpdateResult(null)

      await expect(
        useCase.execute({ groupId: 1, data: { description: 'New desc' } })
      ).rejects.toThrow(PermissionGroupNotFoundError)
    })

    it('should invalidate cache for all users in the group', async () => {
      const existing = createPermissionGroup({ id: 1, name: 'Old' })
      const updated = createPermissionGroup({ id: 1, name: 'New' })
      mockGroupRepo._setTxFindByIdResult(existing)
      mockGroupRepo._setTxFindByNameResult(null)
      mockGroupRepo._setTxUpdateResult(updated)
      mockUserRepo._setUserIdsByGroupIdResult(['user-1', 'user-2'])

      await useCase.execute({ groupId: 1, data: { name: 'New' } })

      const invalidated = mockCacheInvalidator._getInvalidatedUserIds()
      expect(invalidated).toEqual(['user-1', 'user-2'])
    })

    it('should not invalidate cache when no users are in the group', async () => {
      const existing = createPermissionGroup({ id: 1, name: 'Old' })
      const updated = createPermissionGroup({ id: 1, name: 'New' })
      mockGroupRepo._setTxFindByIdResult(existing)
      mockGroupRepo._setTxFindByNameResult(null)
      mockGroupRepo._setTxUpdateResult(updated)
      mockUserRepo._setUserIdsByGroupIdResult([])

      await useCase.execute({ groupId: 1, data: { name: 'New' } })

      expect(mockCacheInvalidator.invalidateByUserId).not.toHaveBeenCalled()
    })
  })
})
