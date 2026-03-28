import { beforeEach, describe, expect, it } from 'bun:test'
import { RemoveUserFromGroupUseCase } from '@/enterprise/identity/application/use-cases/access-control/remove-user-from-group.use-case'
import { UserNotFoundError } from '@/enterprise/identity/domain/errors/user.errors'
import { createUser, resetUserFactory } from '../../../../../factories/user.factory'
import { createMockPermissionCacheInvalidator } from '../../../../../mocks/permission-cache-invalidator.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'
import { createMockUserRepository } from '../../../../../mocks/user.repository.mock'

describe('RemoveUserFromGroupUseCase', () => {
  let useCase: RemoveUserFromGroupUseCase
  let mockRepo: ReturnType<typeof createMockUserRepository>
  let mockUow: ReturnType<typeof createMockUnitOfWork>
  let mockCacheInvalidator: ReturnType<typeof createMockPermissionCacheInvalidator>

  beforeEach(() => {
    resetUserFactory()
    mockRepo = createMockUserRepository()
    mockUow = createMockUnitOfWork()
    mockCacheInvalidator = createMockPermissionCacheInvalidator()
    useCase = new RemoveUserFromGroupUseCase(mockRepo, mockUow, mockCacheInvalidator)
  })

  describe('execute', () => {
    it('should remove user from group successfully', async () => {
      const user = createUser({ id: 'user-1' })
      mockRepo._setTxFindByIdResult(user)
      mockRepo._setTxRemoveUserFromGroupResult(true)

      const result = await useCase.execute({ userId: 'user-1', groupId: 5 })

      expect(result.removed).toBe(true)
      expect(result.userId).toBe('user-1')
      expect(result.groupId).toBe(5)
      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockRepo.txRemoveUserFromGroup).toHaveBeenCalledTimes(1)
    })

    it('should throw UserNotFoundError when user does not exist', async () => {
      mockRepo._setTxFindByIdResult(null)

      await expect(useCase.execute({ userId: 'non-existent', groupId: 1 })).rejects.toThrow(
        UserNotFoundError
      )

      expect(mockRepo.txRemoveUserFromGroup).not.toHaveBeenCalled()
    })

    it('should return removed=false when user was not in the group', async () => {
      const user = createUser({ id: 'user-1' })
      mockRepo._setTxFindByIdResult(user)
      mockRepo._setTxRemoveUserFromGroupResult(false)

      const result = await useCase.execute({ userId: 'user-1', groupId: 999 })

      expect(result.removed).toBe(false)
    })

    it('should invalidate permission cache when removal is successful', async () => {
      const user = createUser({ id: 'user-1' })
      mockRepo._setTxFindByIdResult(user)
      mockRepo._setTxRemoveUserFromGroupResult(true)

      await useCase.execute({ userId: 'user-1', groupId: 5 })

      expect(mockCacheInvalidator.invalidateByUserId).toHaveBeenCalledWith('user-1')
    })

    it('should NOT invalidate permission cache when removal returns false', async () => {
      const user = createUser({ id: 'user-1' })
      mockRepo._setTxFindByIdResult(user)
      mockRepo._setTxRemoveUserFromGroupResult(false)

      await useCase.execute({ userId: 'user-1', groupId: 999 })

      expect(mockCacheInvalidator.invalidateByUserId).not.toHaveBeenCalled()
    })

    it('should use transaction for the operation', async () => {
      const user = createUser({ id: 'user-1' })
      mockRepo._setTxFindByIdResult(user)
      mockRepo._setTxRemoveUserFromGroupResult(true)

      await useCase.execute({ userId: 'user-1', groupId: 1 })

      expect(mockUow._getTransactionCount()).toBe(1)
    })
  })
})
