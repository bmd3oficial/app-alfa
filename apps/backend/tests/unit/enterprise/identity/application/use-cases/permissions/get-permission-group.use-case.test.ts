import { beforeEach, describe, expect, it } from 'bun:test'
import { GetPermissionGroupUseCase } from '@/enterprise/identity/application/use-cases/permissions/get-permission-group.use-case'
import { PermissionGroupNotFoundError } from '@/enterprise/identity/domain/errors/permission-group.errors'
import {
  createPermissions,
  resetPermissionFactory,
} from '../../../../../factories/permission.factory'
import {
  createPermissionGroupWithPermissions,
  resetPermissionGroupFactory,
} from '../../../../../factories/permission-group.factory'
import { createMockPermissionGroupRepository } from '../../../../../mocks/permission-group.repository.mock'

describe('GetPermissionGroupUseCase', () => {
  let useCase: GetPermissionGroupUseCase
  let mockRepo: ReturnType<typeof createMockPermissionGroupRepository>

  beforeEach(() => {
    resetPermissionGroupFactory()
    resetPermissionFactory()
    mockRepo = createMockPermissionGroupRepository()
    useCase = new GetPermissionGroupUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return permission group with permissions when found', async () => {
      const permissions = createPermissions(2)
      const group = createPermissionGroupWithPermissions({ id: 1, name: 'Admin', permissions })
      mockRepo._setFindByIdWithPermissionsResult(group)

      const result = await useCase.execute({ groupId: 1 })

      expect(result.id).toBe(1)
      expect(result.name).toBe('Admin')
      expect(result.permissions).toHaveLength(2)
      expect(mockRepo.findByIdWithPermissions).toHaveBeenCalledWith(1)
    })

    it('should throw PermissionGroupNotFoundError when group does not exist', async () => {
      mockRepo._setFindByIdWithPermissionsResult(null)

      await expect(useCase.execute({ groupId: 999 })).rejects.toThrow(PermissionGroupNotFoundError)
    })

    it('should return group with empty permissions', async () => {
      const group = createPermissionGroupWithPermissions({ id: 1, permissions: [] })
      mockRepo._setFindByIdWithPermissionsResult(group)

      const result = await useCase.execute({ groupId: 1 })

      expect(result.permissions).toHaveLength(0)
    })
  })
})
