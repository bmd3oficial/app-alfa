import { beforeEach, describe, expect, it } from 'bun:test'
import {
  CreateCategoryUseCase,
  DeleteCategoryUseCase,
  GetCategoryUseCase,
  ListCategoriesUseCase,
  UpdateCategoryUseCase,
} from '@/enterprise/finance/application/use-cases/categories-crud.use-case'
import { CategoryNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'
import { createCategory, resetCategoryFactory } from '../../../../factories/finance-catalog.factory'
import { createMockCategoryRepository } from '../../../../mocks/category.repository.mock'

describe('Categories CRUD Use Cases', () => {
  let mockRepo: ReturnType<typeof createMockCategoryRepository>

  beforeEach(() => {
    resetCategoryFactory()
    mockRepo = createMockCategoryRepository()
  })

  describe('ListCategoriesUseCase', () => {
    let useCase: ListCategoriesUseCase

    beforeEach(() => {
      useCase = new ListCategoriesUseCase(mockRepo)
    })

    it('should return all categories', async () => {
      const categories = [createCategory({ id: 1 }), createCategory({ id: 2 })]
      mockRepo._setFindAllResult(categories)

      const result = await useCase.execute()

      expect(result).toEqual(categories)
      expect(mockRepo.findAll).toHaveBeenCalledTimes(1)
    })

    it('should pass options to repository', async () => {
      mockRepo._setFindAllResult([])

      await useCase.execute({ activeOnly: true, skip: 5, limit: 10 })

      const callArgs = (mockRepo.findAll as Function).mock.calls[0]
      expect(callArgs[0]).toEqual({ activeOnly: true, skip: 5, limit: 10 })
    })

    it('should return empty array when no categories', async () => {
      mockRepo._setFindAllResult([])

      const result = await useCase.execute()

      expect(result).toEqual([])
    })
  })

  describe('GetCategoryUseCase', () => {
    let useCase: GetCategoryUseCase

    beforeEach(() => {
      useCase = new GetCategoryUseCase(mockRepo)
    })

    it('should return category by id', async () => {
      const category = createCategory({ id: 1, name: 'Utilities' })
      mockRepo._setFindByIdResult(category)

      const result = await useCase.execute(1)

      expect(result).toEqual(category)
    })

    it('should throw CategoryNotFoundError when not found', async () => {
      mockRepo._setFindByIdResult(null)

      await expect(useCase.execute(999)).rejects.toThrow(CategoryNotFoundError)
    })
  })

  describe('CreateCategoryUseCase', () => {
    let useCase: CreateCategoryUseCase

    beforeEach(() => {
      useCase = new CreateCategoryUseCase(mockRepo)
    })

    it('should create category', async () => {
      const created = createCategory({ id: 1, name: 'Utilities', color: '#FF0000' })
      mockRepo._setCreateResult(created)

      const result = await useCase.execute({
        name: 'Utilities',
        description: 'Utility bills',
        color: '#FF0000',
      })

      expect(result).toEqual(created)
      expect(mockRepo.create).toHaveBeenCalledTimes(1)
    })
  })

  describe('UpdateCategoryUseCase', () => {
    let useCase: UpdateCategoryUseCase

    beforeEach(() => {
      useCase = new UpdateCategoryUseCase(mockRepo)
    })

    it('should update category', async () => {
      const updated = createCategory({ id: 1, name: 'Updated Name' })
      mockRepo._setUpdateResult(updated)

      const result = await useCase.execute(1, { name: 'Updated Name' })

      expect(result).toEqual(updated)
      expect(mockRepo.update).toHaveBeenCalledTimes(1)
    })

    it('should throw CategoryNotFoundError when update returns null', async () => {
      mockRepo._setUpdateResult(null)

      await expect(useCase.execute(999, { name: 'Test' })).rejects.toThrow(CategoryNotFoundError)
    })
  })

  describe('DeleteCategoryUseCase', () => {
    let useCase: DeleteCategoryUseCase

    beforeEach(() => {
      useCase = new DeleteCategoryUseCase(mockRepo)
    })

    it('should delete category', async () => {
      mockRepo._setDeleteResult(true)

      const result = await useCase.execute(1)

      expect(result).toEqual({ deleted: true, categoryId: 1 })
      expect(mockRepo.delete).toHaveBeenCalledTimes(1)
    })

    it('should throw CategoryNotFoundError when delete returns false', async () => {
      mockRepo._setDeleteResult(false)

      await expect(useCase.execute(999)).rejects.toThrow(CategoryNotFoundError)
    })
  })
})
