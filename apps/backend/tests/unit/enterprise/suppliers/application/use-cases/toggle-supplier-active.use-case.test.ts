import { beforeEach, describe, expect, it } from 'bun:test'
import { ToggleSupplierActiveUseCase } from '@/enterprise/suppliers/application/use-cases/toggle-supplier-active.use-case'
import { SupplierNotFoundError } from '@/enterprise/suppliers/domain/errors/supplier.errors'
import { createSupplier, resetSupplierFactory } from '../../../../factories/supplier.factory'
import { createMockSupplierRepository } from '../../../../mocks/supplier.repository.mock'

describe('ToggleSupplierActiveUseCase', () => {
  const mockRepo = createMockSupplierRepository()
  let useCase: ToggleSupplierActiveUseCase

  beforeEach(() => {
    mockRepo._reset()
    resetSupplierFactory()
    useCase = new ToggleSupplierActiveUseCase(mockRepo)
  })

  it('toggles an active supplier to inactive', async () => {
    const toggledSupplier = createSupplier({ status: 'Inativo' })
    mockRepo._setToggleActiveResult(toggledSupplier)

    const result = await useCase.execute({ supplierId: 1 })

    expect(result).toEqual(toggledSupplier)
    expect(result.status).toBe('Inativo')
    expect(mockRepo.toggleActive).toHaveBeenCalledWith(1)
  })

  it('toggles an inactive supplier to active', async () => {
    const toggledSupplier = createSupplier({ status: 'Ativo' })
    mockRepo._setToggleActiveResult(toggledSupplier)

    const result = await useCase.execute({ supplierId: 1 })

    expect(result.status).toBe('Ativo')
  })

  it('throws SupplierNotFoundError when supplier does not exist', async () => {
    mockRepo._setToggleActiveResult(null)

    await expect(useCase.execute({ supplierId: 999 })).rejects.toBeInstanceOf(SupplierNotFoundError)
  })
})
