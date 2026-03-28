import { beforeEach, describe, expect, it } from 'bun:test'
import { GetSupplierByDocumentUseCase } from '@/enterprise/suppliers/application/use-cases/get-supplier-by-document.use-case'
import { SupplierNotFoundError } from '@/enterprise/suppliers/domain/errors/supplier.errors'
import { createSupplier, resetSupplierFactory } from '../../../../factories/supplier.factory'
import { createMockSupplierRepository } from '../../../../mocks/supplier.repository.mock'

describe('GetSupplierByDocumentUseCase', () => {
  const mockRepo = createMockSupplierRepository()
  let useCase: GetSupplierByDocumentUseCase

  beforeEach(() => {
    mockRepo._reset()
    resetSupplierFactory()
    useCase = new GetSupplierByDocumentUseCase(mockRepo)
  })

  it('returns supplier by normalized document', async () => {
    const supplier = createSupplier({ document: '11222333000181' })
    mockRepo._setFindByDocumentResult(supplier)

    const result = await useCase.execute({ document: '11.222.333/0001-81' })

    expect(result).toEqual(supplier)
    expect(mockRepo.findByDocument).toHaveBeenCalledWith('11222333000181')
  })

  it('throws SupplierNotFoundError when not found', async () => {
    mockRepo._setFindByDocumentResult(null)

    await expect(useCase.execute({ document: '11222333000181' })).rejects.toBeInstanceOf(
      SupplierNotFoundError
    )
  })

  it('normalizes document before querying', async () => {
    mockRepo._setFindByDocumentResult(null)

    try {
      await useCase.execute({ document: '11.222.333/0001-81' })
    } catch {
      // Expected to throw
    }

    expect(mockRepo.findByDocument).toHaveBeenCalledWith('11222333000181')
  })
})
