import { beforeEach, describe, expect, it } from 'bun:test'
import { ListPermissionsUseCase } from '@/enterprise/identity/application/use-cases/permissions/list-permissions.use-case'
import {
  createPermissions,
  resetPermissionFactory,
} from '../../../../../factories/permission.factory'
import { createMockPermissionRepository } from '../../../../../mocks/permission.repository.mock'

describe('ListPermissionsUseCase', () => {
  let useCase: ListPermissionsUseCase
  let mockRepo: ReturnType<typeof createMockPermissionRepository>

  beforeEach(() => {
    resetPermissionFactory()
    mockRepo = createMockPermissionRepository()
    useCase = new ListPermissionsUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return all permissions', async () => {
      const permissions = createPermissions(3)
      mockRepo._setFindAllResult(permissions)

      const result = await useCase.execute({})

      expect(result).toHaveLength(3)
      expect(mockRepo.findAll).toHaveBeenCalledTimes(1)
    })

    it('should filter by module when provided', async () => {
      const permissions = createPermissions(2, { module: 'users' })
      mockRepo._setFindAllResult(permissions)

      const result = await useCase.execute({ module: 'users' })

      expect(result).toHaveLength(2)
      expect(mockRepo.findAll).toHaveBeenCalledWith({ module: 'users' })
    })

    it('should return empty array when no permissions exist', async () => {
      mockRepo._setFindAllResult([])

      const result = await useCase.execute({})

      expect(result).toHaveLength(0)
    })
  })
})
