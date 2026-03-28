import { beforeEach, describe, expect, it } from 'bun:test'
import { DeleteSupplierUseCase } from '@/enterprise/suppliers/application/use-cases/delete-supplier.use-case'
import { SupplierNotFoundError } from '@/enterprise/suppliers/domain/errors/supplier.errors'
import { createSupplier, resetSupplierFactory } from '../../../../factories/supplier.factory'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockSupplierRepository } from '../../../../mocks/supplier.repository.mock'

describe('DeleteSupplierUseCase', () => {
  const mockRepo = createMockSupplierRepository()
  const mockEventBus = createMockEventBus()
  let useCase: DeleteSupplierUseCase

  beforeEach(() => {
    mockRepo._reset()
    mockEventBus._reset()
    resetSupplierFactory()
    useCase = new DeleteSupplierUseCase(mockRepo, mockEventBus)
  })

  it('soft-deletes a supplier successfully', async () => {
    const supplier = createSupplier()
    mockRepo._setFindByIdResult(supplier)
    mockRepo._setSoftDeleteResult(true)

    const result = await useCase.execute({ supplierId: supplier.id })

    expect(result).toEqual({ deleted: true, supplierId: supplier.id })
    expect(mockRepo.softDelete).toHaveBeenCalledWith(supplier.id)
    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
  })

  it('throws SupplierNotFoundError when supplier does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ supplierId: 999 })).rejects.toBeInstanceOf(SupplierNotFoundError)
  })

  it('calls findById and softDelete (no transaction needed)', async () => {
    const supplier = createSupplier()
    mockRepo._setFindByIdResult(supplier)
    mockRepo._setSoftDeleteResult(true)

    await useCase.execute({ supplierId: supplier.id })

    expect(mockRepo.findById).toHaveBeenCalledTimes(1)
    expect(mockRepo.softDelete).toHaveBeenCalledTimes(1)
  })
})
