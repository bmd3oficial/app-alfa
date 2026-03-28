import { beforeEach, describe, expect, it } from 'bun:test'
import { ListSupplierTransactionsUseCase } from '@/enterprise/suppliers/application/use-cases/list-supplier-transactions.use-case'
import { SupplierNotFoundError } from '@/enterprise/suppliers/domain/errors/supplier.errors'
import {
  createSupplier,
  createSupplierTransaction,
  resetSupplierFactory,
} from '../../../../factories/supplier.factory'
import { createMockSupplierRepository } from '../../../../mocks/supplier.repository.mock'

describe('ListSupplierTransactionsUseCase', () => {
  const mockRepo = createMockSupplierRepository()
  let useCase: ListSupplierTransactionsUseCase

  beforeEach(() => {
    mockRepo._reset()
    resetSupplierFactory()
    useCase = new ListSupplierTransactionsUseCase(mockRepo)
  })

  it('returns transactions for an existing supplier', async () => {
    const supplier = createSupplier()
    const transactions = [createSupplierTransaction(), createSupplierTransaction()]
    mockRepo._setFindByIdResult(supplier)
    mockRepo._setGetTransactionsResult(transactions)

    const result = await useCase.execute({ supplierId: supplier.id })

    expect(result).toEqual(transactions)
    expect(mockRepo.findById).toHaveBeenCalledWith(supplier.id)
    expect(mockRepo.getTransactions).toHaveBeenCalledWith(supplier.id)
  })

  it('throws SupplierNotFoundError when supplier does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ supplierId: 999 })).rejects.toBeInstanceOf(SupplierNotFoundError)
  })

  it('returns empty array when supplier has no transactions', async () => {
    const supplier = createSupplier()
    mockRepo._setFindByIdResult(supplier)
    mockRepo._setGetTransactionsResult([])

    const result = await useCase.execute({ supplierId: supplier.id })

    expect(result).toEqual([])
  })
})
