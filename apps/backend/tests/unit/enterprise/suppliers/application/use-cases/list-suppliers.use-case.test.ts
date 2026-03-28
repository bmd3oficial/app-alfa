import { beforeEach, describe, expect, it } from 'bun:test'
import { ListSuppliersUseCase } from '@/enterprise/suppliers/application/use-cases/list-suppliers.use-case'
import { createSuppliers, resetSupplierFactory } from '../../../../factories/supplier.factory'
import { createMockSupplierRepository } from '../../../../mocks/supplier.repository.mock'

describe('ListSuppliersUseCase', () => {
  const mockRepo = createMockSupplierRepository()
  let useCase: ListSuppliersUseCase

  beforeEach(() => {
    mockRepo._reset()
    resetSupplierFactory()
    useCase = new ListSuppliersUseCase(mockRepo)
  })

  it('returns suppliers with total count', async () => {
    const suppliers = createSuppliers(3)
    mockRepo._setFindAllResult(suppliers)
    mockRepo._setCountResult(3)

    const result = await useCase.execute({})

    expect(result.suppliers).toEqual(suppliers)
    expect(result.total).toBe(3)
  })

  it('passes filter options to repository', async () => {
    mockRepo._setFindAllResult([])
    mockRepo._setCountResult(0)

    await useCase.execute({
      limit: 10,
      offset: 5,
      search: 'test',
      status: 'Ativo',
      category: 'Transporte',
    })

    expect(mockRepo.findAll).toHaveBeenCalledWith({
      limit: 10,
      offset: 5,
      search: 'test',
      status: 'Ativo',
      category: 'Transporte',
    })
  })

  it('uses deprecated categoria field as fallback', async () => {
    mockRepo._setFindAllResult([])
    mockRepo._setCountResult(0)

    await useCase.execute({ categoria: 'Transporte' })

    expect(mockRepo.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ category: 'Transporte' })
    )
  })

  it('returns empty list when no suppliers exist', async () => {
    mockRepo._setFindAllResult([])
    mockRepo._setCountResult(0)

    const result = await useCase.execute({})

    expect(result.suppliers).toEqual([])
    expect(result.total).toBe(0)
  })
})
