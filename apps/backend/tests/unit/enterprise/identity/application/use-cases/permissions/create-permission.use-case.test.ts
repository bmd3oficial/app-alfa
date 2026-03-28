import { beforeEach, describe, expect, it } from 'bun:test'
import { CreatePermissionUseCase } from '@/enterprise/identity/application/use-cases/permissions/create-permission.use-case'
import { PermissionCodeAlreadyExistsError } from '@/enterprise/identity/domain/errors/permission-group.errors'
import {
  createPermission,
  resetPermissionFactory,
} from '../../../../../factories/permission.factory'
import { createMockPermissionRepository } from '../../../../../mocks/permission.repository.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'

describe('CreatePermissionUseCase', () => {
  let useCase: CreatePermissionUseCase
  let mockRepo: ReturnType<typeof createMockPermissionRepository>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetPermissionFactory()
    mockRepo = createMockPermissionRepository()
    mockUow = createMockUnitOfWork()
    useCase = new CreatePermissionUseCase(mockRepo, mockUow)
  })

  describe('execute', () => {
    it('should create a permission successfully', async () => {
      const newPermission = createPermission({
        code: 'view_users',
        name: 'View Users',
        module: 'users',
      })
      mockRepo._setTxFindByCodeResult(null)
      mockRepo._setTxCreateResult(newPermission)

      const result = await useCase.execute({
        code: 'view_users',
        name: 'View Users',
        module: 'users',
      })

      expect(result.code).toBe('view_users')
      expect(result.name).toBe('View Users')
      expect(result.module).toBe('users')
      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockRepo.txCreate).toHaveBeenCalledTimes(1)
    })

    it('should throw PermissionCodeAlreadyExistsError when code already exists', async () => {
      const existingPermission = createPermission({ code: 'view_users' })
      mockRepo._setTxFindByCodeResult(existingPermission)

      await expect(
        useCase.execute({ code: 'view_users', name: 'View Users', module: 'users' })
      ).rejects.toThrow(PermissionCodeAlreadyExistsError)

      expect(mockRepo.txCreate).not.toHaveBeenCalled()
    })

    it('should create permission with optional description', async () => {
      const newPermission = createPermission({
        code: 'edit_users',
        name: 'Edit Users',
        description: 'Allows editing user profiles',
        module: 'users',
      })
      mockRepo._setTxFindByCodeResult(null)
      mockRepo._setTxCreateResult(newPermission)

      const result = await useCase.execute({
        code: 'edit_users',
        name: 'Edit Users',
        description: 'Allows editing user profiles',
        module: 'users',
      })

      expect(result.description).toBe('Allows editing user profiles')
    })

    it('should use transaction for uniqueness check and creation', async () => {
      const newPermission = createPermission()
      mockRepo._setTxFindByCodeResult(null)
      mockRepo._setTxCreateResult(newPermission)

      await useCase.execute({ code: 'test', name: 'Test', module: 'test' })

      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockRepo.txFindByCode).toHaveBeenCalledTimes(1)
      expect(mockRepo.txCreate).toHaveBeenCalledTimes(1)
    })
  })
})
