import { beforeEach, describe, expect, it } from 'bun:test'
import {
  CreateCostCenterUseCase,
  DeleteCostCenterUseCase,
  GetCostCenterUseCase,
  ListCostCentersUseCase,
  UpdateCostCenterUseCase,
} from '@/enterprise/finance/application/use-cases/cost-centers-crud.use-case'
import {
  CostCenterCodeAlreadyExistsError,
  CostCenterNotFoundError,
} from '@/enterprise/finance/domain/errors/account.errors'
import {
  createCostCenter,
  resetCostCenterFactory,
} from '../../../../factories/finance-catalog.factory'
import { createMockCostCenterRepository } from '../../../../mocks/cost-center.repository.mock'

describe('Cost Centers CRUD Use Cases', () => {
  let mockRepo: ReturnType<typeof createMockCostCenterRepository>

  beforeEach(() => {
    resetCostCenterFactory()
    mockRepo = createMockCostCenterRepository()
  })

  describe('ListCostCentersUseCase', () => {
    let useCase: ListCostCentersUseCase

    beforeEach(() => {
      useCase = new ListCostCentersUseCase(mockRepo)
    })

    it('should return all cost centers', async () => {
      const centers = [createCostCenter({ id: 1 }), createCostCenter({ id: 2 })]
      mockRepo._setFindAllResult(centers)

      const result = await useCase.execute()

      expect(result).toEqual(centers)
      expect(mockRepo.findAll).toHaveBeenCalledTimes(1)
    })

    it('should pass options to repository', async () => {
      mockRepo._setFindAllResult([])

      await useCase.execute({ activeOnly: true, skip: 0, limit: 25 })

      const callArgs = (mockRepo.findAll as Function).mock.calls[0]
      expect(callArgs[0]).toEqual({ activeOnly: true, skip: 0, limit: 25 })
    })
  })

  describe('GetCostCenterUseCase', () => {
    let useCase: GetCostCenterUseCase

    beforeEach(() => {
      useCase = new GetCostCenterUseCase(mockRepo)
    })

    it('should return cost center by id', async () => {
      const center = createCostCenter({ id: 1, name: 'Engineering' })
      mockRepo._setFindByIdResult(center)

      const result = await useCase.execute(1)

      expect(result).toEqual(center)
    })

    it('should throw CostCenterNotFoundError when not found', async () => {
      mockRepo._setFindByIdResult(null)

      await expect(useCase.execute(999)).rejects.toThrow(CostCenterNotFoundError)
    })
  })

  describe('CreateCostCenterUseCase', () => {
    let useCase: CreateCostCenterUseCase

    beforeEach(() => {
      useCase = new CreateCostCenterUseCase(mockRepo)
    })

    it('should create cost center when code is unique', async () => {
      const created = createCostCenter({ id: 1, code: 'CC-001', name: 'Engineering' })
      mockRepo._setFindByCodeResult(null)
      mockRepo._setCreateResult(created)

      const result = await useCase.execute({
        code: 'CC-001',
        name: 'Engineering',
      })

      expect(result).toEqual(created)
      expect(mockRepo.findByCode).toHaveBeenCalledTimes(1)
      expect(mockRepo.create).toHaveBeenCalledTimes(1)
    })

    it('should throw CostCenterCodeAlreadyExistsError when code already exists', async () => {
      const existing = createCostCenter({ id: 1, code: 'CC-001' })
      mockRepo._setFindByCodeResult(existing)

      await expect(useCase.execute({ code: 'CC-001', name: 'New Center' })).rejects.toThrow(
        CostCenterCodeAlreadyExistsError
      )
    })
  })

  describe('UpdateCostCenterUseCase', () => {
    let useCase: UpdateCostCenterUseCase

    beforeEach(() => {
      useCase = new UpdateCostCenterUseCase(mockRepo)
    })

    it('should update cost center', async () => {
      const updated = createCostCenter({ id: 1, name: 'Updated Center' })
      mockRepo._setUpdateResult(updated)

      const result = await useCase.execute(1, { name: 'Updated Center' })

      expect(result).toEqual(updated)
    })

    it('should throw CostCenterNotFoundError when update returns null', async () => {
      mockRepo._setUpdateResult(null)

      await expect(useCase.execute(999, { name: 'Test' })).rejects.toThrow(CostCenterNotFoundError)
    })

    it('should check for code conflict when updating code', async () => {
      const conflicting = createCostCenter({ id: 2, code: 'CC-002' })
      mockRepo._setFindByCodeResult(conflicting)

      await expect(useCase.execute(1, { code: 'CC-002' })).rejects.toThrow(
        CostCenterCodeAlreadyExistsError
      )
    })

    it('should allow updating code to same value on same entity', async () => {
      const existing = createCostCenter({ id: 1, code: 'CC-001' })
      mockRepo._setFindByCodeResult(existing)
      mockRepo._setUpdateResult(existing)

      const result = await useCase.execute(1, { code: 'CC-001' })

      expect(result).toEqual(existing)
    })

    it('should not check code when code is not in update input', async () => {
      const updated = createCostCenter({ id: 1, name: 'New Name' })
      mockRepo._setUpdateResult(updated)

      await useCase.execute(1, { name: 'New Name' })

      expect(mockRepo.findByCode).not.toHaveBeenCalled()
    })
  })

  describe('DeleteCostCenterUseCase', () => {
    let useCase: DeleteCostCenterUseCase

    beforeEach(() => {
      useCase = new DeleteCostCenterUseCase(mockRepo)
    })

    it('should delete cost center', async () => {
      mockRepo._setDeleteResult(true)

      const result = await useCase.execute(1)

      expect(result).toEqual({ deleted: true, costCenterId: 1 })
    })

    it('should throw CostCenterNotFoundError when delete returns false', async () => {
      mockRepo._setDeleteResult(false)

      await expect(useCase.execute(999)).rejects.toThrow(CostCenterNotFoundError)
    })
  })
})
