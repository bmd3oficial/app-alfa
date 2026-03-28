import { beforeEach, describe, expect, it } from 'bun:test'
import { GetSupplierStatsUseCase } from '@/enterprise/suppliers/application/use-cases/get-supplier-stats.use-case'
import { SupplierNotFoundError } from '@/enterprise/suppliers/domain/errors/supplier.errors'
import { createSupplierStats, resetSupplierFactory } from '../../../../factories/supplier.factory'
import { createMockSupplierRepository } from '../../../../mocks/supplier.repository.mock'

describe('GetSupplierStatsUseCase', () => {
  const mockRepo = createMockSupplierRepository()
  let useCase: GetSupplierStatsUseCase

  beforeEach(() => {
    mockRepo._reset()
    resetSupplierFactory()
    useCase = new GetSupplierStatsUseCase(mockRepo)
  })

  it('returns supplier stats', async () => {
    const stats = createSupplierStats({ supplierId: 1 })
    mockRepo._setGetStatsResult(stats)

    const result = await useCase.execute({ supplierId: 1 })

    expect(result).toEqual(stats)
    expect(mockRepo.getStats).toHaveBeenCalledWith(1)
  })

  it('throws SupplierNotFoundError when stats not found', async () => {
    mockRepo._setGetStatsResult(null)

    await expect(useCase.execute({ supplierId: 999 })).rejects.toBeInstanceOf(SupplierNotFoundError)
  })
})
