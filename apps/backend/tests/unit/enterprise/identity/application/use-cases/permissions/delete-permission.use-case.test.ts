import { beforeEach, describe, expect, it } from 'bun:test'
import { DeletePermissionUseCase } from '@/enterprise/identity/application/use-cases/permissions/delete-permission.use-case'
import {
  PermissionInUseError,
  PermissionNotFoundError,
} from '@/enterprise/identity/domain/errors/permission-group.errors'
import {
  createPermission,
  resetPermissionFactory,
} from '../../../../../factories/permission.factory'
import { createMockPermissionRepository } from '../../../../../mocks/permission.repository.mock'
import { createMockPermissionGroupRepository } from '../../../../../mocks/permission-group.repository.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'

describe('DeletePermissionUseCase', () => {
  let useCase: DeletePermissionUseCase
  let mockPermRepo: ReturnType<typeof createMockPermissionRepository>
  let mockGroupRepo: ReturnType<typeof createMockPermissionGroupRepository>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetPermissionFactory()
    mockPermRepo = createMockPermissionRepository()
    mockGroupRepo = createMockPermissionGroupRepository()
    mockUow = createMockUnitOfWork()
    useCase = new DeletePermissionUseCase(mockPermRepo, mockGroupRepo, mockUow)
  })

  describe('execute', () => {
    it('should delete a permission successfully', async () => {
      const permission = createPermission({ id: 1 })
      mockPermRepo._setTxFindByIdResult(permission)
      mockGroupRepo._setGroupIdsByPermissionIdResult([])
      mockPermRepo._setTxDeleteResult(true)

      const result = await useCase.execute({ id: 1 })

      expect(result.deleted).toBe(true)
      expect(result.id).toBe(1)
      expect(mockUow._getTransactionCount()).toBe(1)
    })

    it('should throw PermissionNotFoundError when permission does not exist', async () => {
      mockPermRepo._setTxFindByIdResult(null)

      await expect(useCase.execute({ id: 999 })).rejects.toThrow(PermissionNotFoundError)

      expect(mockPermRepo.txDelete).not.toHaveBeenCalled()
    })

    it('should throw PermissionInUseError when permission is assigned to groups', async () => {
      const permission = createPermission({ id: 1 })
      mockPermRepo._setTxFindByIdResult(permission)
      mockGroupRepo._setGroupIdsByPermissionIdResult([1, 2])

      await expect(useCase.execute({ id: 1 })).rejects.toThrow(PermissionInUseError)

      expect(mockPermRepo.txDelete).not.toHaveBeenCalled()
    })

    it('should use transaction for existence check and deletion', async () => {
      const permission = createPermission({ id: 1 })
      mockPermRepo._setTxFindByIdResult(permission)
      mockGroupRepo._setGroupIdsByPermissionIdResult([])
      mockPermRepo._setTxDeleteResult(true)

      await useCase.execute({ id: 1 })

      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockPermRepo.txFindById).toHaveBeenCalledTimes(1)
      expect(mockGroupRepo.txGetGroupIdsByPermissionId).toHaveBeenCalledTimes(1)
      expect(mockPermRepo.txDelete).toHaveBeenCalledTimes(1)
    })
  })
})
