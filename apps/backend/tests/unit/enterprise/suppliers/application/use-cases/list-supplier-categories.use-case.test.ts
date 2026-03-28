import { beforeEach, describe, expect, it } from 'bun:test'
import { ListSupplierCategoriesUseCase } from '@/enterprise/suppliers/application/use-cases/list-supplier-categories.use-case'
import {
  createSupplierCategory,
  resetSupplierFactory,
} from '../../../../factories/supplier.factory'
import { createMockSupplierRepository } from '../../../../mocks/supplier.repository.mock'

describe('ListSupplierCategoriesUseCase', () => {
  const mockRepo = createMockSupplierRepository()
  let useCase: ListSupplierCategoriesUseCase

  beforeEach(() => {
    mockRepo._reset()
    resetSupplierFactory()
    useCase = new ListSupplierCategoriesUseCase(mockRepo)
  })

  it('returns all categories', async () => {
    const categories = [
      createSupplierCategory({ name: 'Transporte', count: 5 }),
      createSupplierCategory({ name: 'Manutencao', count: 3 }),
    ]
    mockRepo._setGetCategoriesResult(categories)

    const result = await useCase.execute()

    expect(result).toEqual(categories)
    expect(mockRepo.getCategories).toHaveBeenCalledTimes(1)
  })

  it('returns empty array when no categories exist', async () => {
    mockRepo._setGetCategoriesResult([])

    const result = await useCase.execute()

    expect(result).toEqual([])
  })
})
