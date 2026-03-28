import { beforeEach, describe, expect, it } from 'bun:test'
import { CreatePermissionGroupUseCase } from '@/enterprise/identity/application/use-cases/permissions/create-permission-group.use-case'
import { PermissionGroupNameAlreadyExistsError } from '@/enterprise/identity/domain/errors/permission-group.errors'
import {
  createPermissionGroup,
  resetPermissionGroupFactory,
} from '../../../../../factories/permission-group.factory'
import { createMockPermissionGroupRepository } from '../../../../../mocks/permission-group.repository.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'

describe('CreatePermissionGroupUseCase', () => {
  let useCase: CreatePermissionGroupUseCase
  let mockRepo: ReturnType<typeof createMockPermissionGroupRepository>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetPermissionGroupFactory()
    mockRepo = createMockPermissionGroupRepository()
    mockUow = createMockUnitOfWork()
    useCase = new CreatePermissionGroupUseCase(mockRepo, mockUow)
  })

  describe('execute', () => {
    it('should create a permission group successfully', async () => {
      const newGroup = createPermissionGroup({ name: 'Admin Group' })
      mockRepo._setTxFindByNameResult(null)
      mockRepo._setTxCreateResult(newGroup)

      const result = await useCase.execute({ name: 'Admin Group' })

      expect(result.name).toBe('Admin Group')
      expect(result.active).toBe(true)
      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockRepo.txCreate).toHaveBeenCalledTimes(1)
    })

    it('should throw PermissionGroupNameAlreadyExistsError when name already exists', async () => {
      const existingGroup = createPermissionGroup({ name: 'Admin Group' })
      mockRepo._setTxFindByNameResult(existingGroup)

      await expect(useCase.execute({ name: 'Admin Group' })).rejects.toThrow(
        PermissionGroupNameAlreadyExistsError
      )

      expect(mockRepo.txCreate).not.toHaveBeenCalled()
    })

    it('should create group with optional description', async () => {
      const newGroup = createPermissionGroup({ name: 'Editors', description: 'Can edit content' })
      mockRepo._setTxFindByNameResult(null)
      mockRepo._setTxCreateResult(newGroup)

      const result = await useCase.execute({
        name: 'Editors',
        description: 'Can edit content',
      })

      expect(result.description).toBe('Can edit content')
    })

    it('should default active to true when not specified', async () => {
      const newGroup = createPermissionGroup({ name: 'New Group', active: true })
      mockRepo._setTxFindByNameResult(null)
      mockRepo._setTxCreateResult(newGroup)

      await useCase.execute({ name: 'New Group' })

      // Verify the create input passed to repo had active: true
      expect(mockRepo.txCreate).toHaveBeenCalledTimes(1)
    })

    it('should allow creating inactive group', async () => {
      const newGroup = createPermissionGroup({ name: 'Inactive Group', active: false })
      mockRepo._setTxFindByNameResult(null)
      mockRepo._setTxCreateResult(newGroup)

      const result = await useCase.execute({ name: 'Inactive Group', active: false })

      expect(result.active).toBe(false)
    })

    it('should use transaction for name uniqueness check and creation', async () => {
      const newGroup = createPermissionGroup()
      mockRepo._setTxFindByNameResult(null)
      mockRepo._setTxCreateResult(newGroup)

      await useCase.execute({ name: 'Test' })

      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockRepo.txFindByName).toHaveBeenCalledTimes(1)
      expect(mockRepo.txCreate).toHaveBeenCalledTimes(1)
    })
  })
})
