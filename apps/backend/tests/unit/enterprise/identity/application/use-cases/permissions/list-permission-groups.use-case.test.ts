import { beforeEach, describe, expect, it } from 'bun:test'
import { ListPermissionGroupsUseCase } from '@/enterprise/identity/application/use-cases/permissions/list-permission-groups.use-case'
import {
  createPermissionGroups,
  resetPermissionGroupFactory,
} from '../../../../../factories/permission-group.factory'
import { createMockPermissionGroupRepository } from '../../../../../mocks/permission-group.repository.mock'

describe('ListPermissionGroupsUseCase', () => {
  let useCase: ListPermissionGroupsUseCase
  let mockRepo: ReturnType<typeof createMockPermissionGroupRepository>

  beforeEach(() => {
    resetPermissionGroupFactory()
    mockRepo = createMockPermissionGroupRepository()
    useCase = new ListPermissionGroupsUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return all permission groups', async () => {
      const groups = createPermissionGroups(3)
      mockRepo._setFindAllResult(groups)

      const result = await useCase.execute({})

      expect(result).toHaveLength(3)
      expect(mockRepo.findAll).toHaveBeenCalledTimes(1)
    })

    it('should pass pagination options to repository', async () => {
      mockRepo._setFindAllResult([])

      await useCase.execute({ limit: 10, offset: 20 })

      expect(mockRepo.findAll).toHaveBeenCalledWith({
        limit: 10,
        offset: 20,
        activeOnly: undefined,
      })
    })

    it('should pass activeOnly filter to repository', async () => {
      mockRepo._setFindAllResult([])

      await useCase.execute({ activeOnly: true })

      expect(mockRepo.findAll).toHaveBeenCalledWith({
        limit: undefined,
        offset: undefined,
        activeOnly: true,
      })
    })

    it('should return empty array when no groups exist', async () => {
      mockRepo._setFindAllResult([])

      const result = await useCase.execute({})

      expect(result).toHaveLength(0)
    })
  })
})
