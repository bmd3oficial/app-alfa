import { beforeEach, describe, expect, it } from 'bun:test'
import { GetSupplierUseCase } from '@/enterprise/suppliers/application/use-cases/get-supplier.use-case'
import { SupplierNotFoundError } from '@/enterprise/suppliers/domain/errors/supplier.errors'
import { createSupplier, resetSupplierFactory } from '../../../../factories/supplier.factory'
import { createMockSupplierRepository } from '../../../../mocks/supplier.repository.mock'

describe('GetSupplierUseCase', () => {
  const mockRepo = createMockSupplierRepository()
  let useCase: GetSupplierUseCase

  beforeEach(() => {
    mockRepo._reset()
    resetSupplierFactory()
    useCase = new GetSupplierUseCase(mockRepo)
  })

  it('returns a supplier by ID', async () => {
    const supplier = createSupplier()
    mockRepo._setFindByIdResult(supplier)

    const result = await useCase.execute({ supplierId: supplier.id })

    expect(result).toEqual(supplier)
    expect(mockRepo.findById).toHaveBeenCalledWith(supplier.id)
  })

  it('throws SupplierNotFoundError when supplier does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ supplierId: 999 })).rejects.toBeInstanceOf(SupplierNotFoundError)
  })
})
