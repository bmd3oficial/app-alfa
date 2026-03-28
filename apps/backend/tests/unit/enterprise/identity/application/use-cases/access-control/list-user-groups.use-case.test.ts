import { beforeEach, describe, expect, it } from 'bun:test'
import { ListUserGroupsUseCase } from '@/enterprise/identity/application/use-cases/access-control/list-user-groups.use-case'
import { UserNotFoundError } from '@/enterprise/identity/domain/errors/user.errors'
import {
  createPermissionGroups,
  resetPermissionGroupFactory,
} from '../../../../../factories/permission-group.factory'
import { createUser, resetUserFactory } from '../../../../../factories/user.factory'
import { createMockUserRepository } from '../../../../../mocks/user.repository.mock'

describe('ListUserGroupsUseCase', () => {
  let useCase: ListUserGroupsUseCase
  let mockRepo: ReturnType<typeof createMockUserRepository>

  beforeEach(() => {
    resetUserFactory()
    resetPermissionGroupFactory()
    mockRepo = createMockUserRepository()
    useCase = new ListUserGroupsUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return groups when user has groups', async () => {
      const groups = createPermissionGroups(3)
      mockRepo._setUserGroupsResult(groups)

      const result = await useCase.execute({ userId: 'user-1' })

      expect(result).toHaveLength(3)
      expect(mockRepo.getUserGroups).toHaveBeenCalledWith('user-1')
      // Should not call findById because groups were found (optimization)
      expect(mockRepo.findById).not.toHaveBeenCalled()
    })

    it('should return empty array when user exists but has no groups', async () => {
      mockRepo._setUserGroupsResult([])
      const user = createUser({ id: 'user-1' })
      mockRepo._setFindByIdResult(user)

      const result = await useCase.execute({ userId: 'user-1' })

      expect(result).toHaveLength(0)
      // Should call findById to verify user exists when groups are empty
      expect(mockRepo.findById).toHaveBeenCalledWith('user-1')
    })

    it('should throw UserNotFoundError when user does not exist and no groups', async () => {
      mockRepo._setUserGroupsResult([])
      mockRepo._setFindByIdResult(null)

      await expect(useCase.execute({ userId: 'non-existent' })).rejects.toThrow(UserNotFoundError)
    })
  })
})
