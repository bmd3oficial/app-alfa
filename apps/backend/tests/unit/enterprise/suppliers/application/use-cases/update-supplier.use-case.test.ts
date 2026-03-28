import { beforeEach, describe, expect, it } from 'bun:test'
import { UpdateSupplierUseCase } from '@/enterprise/suppliers/application/use-cases/update-supplier.use-case'
import {
  DocumentAlreadyExistsError,
  InvalidDocumentError,
  SupplierNotFoundError,
} from '@/enterprise/suppliers/domain/errors/supplier.errors'
import { createSupplier, resetSupplierFactory } from '../../../../factories/supplier.factory'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockSupplierRepository } from '../../../../mocks/supplier.repository.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('UpdateSupplierUseCase', () => {
  const mockRepo = createMockSupplierRepository()
  const mockUow = createMockUnitOfWork()
  const mockEventBus = createMockEventBus()
  let useCase: UpdateSupplierUseCase

  beforeEach(() => {
    mockRepo._reset()
    mockUow._reset()
    mockEventBus._reset()
    resetSupplierFactory()
    useCase = new UpdateSupplierUseCase(mockRepo, mockUow, mockEventBus)
  })

  it('updates a supplier successfully', async () => {
    const existing = createSupplier()
    const updated = createSupplier({ companyName: 'Updated Company' })
    mockRepo._setTxFindByIdResult(existing)
    mockRepo._setTxUpdateResult(updated)

    const result = await useCase.execute({
      supplierId: existing.id,
      data: { companyName: 'Updated Company' },
    })

    expect(result).toEqual(updated)
    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
  })

  it('throws SupplierNotFoundError when supplier does not exist', async () => {
    mockRepo._setTxFindByIdResult(null)

    await expect(
      useCase.execute({ supplierId: 999, data: { companyName: 'Test' } })
    ).rejects.toBeInstanceOf(SupplierNotFoundError)
  })

  it('validates and normalizes new document', async () => {
    const existing = createSupplier({ document: '11222333000181' })
    const updated = createSupplier({ document: '11444777000161' })
    mockRepo._setTxFindByIdResult(existing)
    mockRepo._setTxFindByDocumentResult(null)
    mockRepo._setTxUpdateResult(updated)

    await useCase.execute({
      supplierId: existing.id,
      data: { document: '11.444.777/0001-61' },
    })

    expect(mockRepo.txFindByDocument).toHaveBeenCalledWith(expect.anything(), '11444777000161')
  })

  it('throws InvalidDocumentError for invalid document', async () => {
    const existing = createSupplier()
    mockRepo._setTxFindByIdResult(existing)

    await expect(
      useCase.execute({
        supplierId: existing.id,
        data: { document: '12345' },
      })
    ).rejects.toBeInstanceOf(InvalidDocumentError)
  })

  it('throws DocumentAlreadyExistsError when document belongs to another supplier', async () => {
    const existing = createSupplier({ document: '11222333000181' })
    const another = createSupplier({ id: 99, document: '11444777000161' })
    mockRepo._setTxFindByIdResult(existing)
    mockRepo._setTxFindByDocumentResult(another)

    await expect(
      useCase.execute({
        supplierId: existing.id,
        data: { document: '11.444.777/0001-61' },
      })
    ).rejects.toBeInstanceOf(DocumentAlreadyExistsError)
  })

  it('skips duplicate check when document is unchanged', async () => {
    const existing = createSupplier({ document: '11222333000181' })
    const updated = createSupplier({ document: '11222333000181', companyName: 'Updated' })
    mockRepo._setTxFindByIdResult(existing)
    mockRepo._setTxUpdateResult(updated)

    await useCase.execute({
      supplierId: existing.id,
      data: { document: '11.222.333/0001-81' },
    })

    expect(mockRepo.txFindByDocument).not.toHaveBeenCalled()
  })

  it('allows same supplier to keep its own document', async () => {
    const existing = createSupplier({ id: 5, document: '11444777000161' })
    mockRepo._setTxFindByIdResult(existing)
    mockRepo._setTxFindByDocumentResult(existing) // same supplier returned
    const updated = createSupplier({ document: '11444777000161', companyName: 'Updated' })
    mockRepo._setTxUpdateResult(updated)

    // Should not throw because the found supplier has the same ID
    const result = await useCase.execute({
      supplierId: 5,
      data: { document: '11.444.777/0001-61', companyName: 'Updated' },
    })

    expect(result).toEqual(updated)
  })

  it('allows clearing document to null', async () => {
    const existing = createSupplier({ document: '11222333000181' })
    const updated = createSupplier({ document: null })
    mockRepo._setTxFindByIdResult(existing)
    mockRepo._setTxUpdateResult(updated)

    const result = await useCase.execute({
      supplierId: existing.id,
      data: { document: null },
    })

    expect(result.document).toBeNull()
  })

  it('supports deprecated Portuguese field names', async () => {
    const existing = createSupplier({ document: null })
    const updated = createSupplier({ companyName: 'Empresa Teste' })
    mockRepo._setTxFindByIdResult(existing)
    mockRepo._setTxUpdateResult(updated)

    const result = await useCase.execute({
      supplierId: existing.id,
      data: { razaoSocial: 'Empresa Teste' },
    })

    expect(result).toEqual(updated)
  })

  it('throws SupplierNotFoundError when txUpdate returns null', async () => {
    const existing = createSupplier()
    mockRepo._setTxFindByIdResult(existing)
    mockRepo._setTxUpdateResult(null)

    await expect(
      useCase.execute({
        supplierId: existing.id,
        data: { companyName: 'Test' },
      })
    ).rejects.toBeInstanceOf(SupplierNotFoundError)
  })

  it('uses transaction for atomicity', async () => {
    const existing = createSupplier({ document: null })
    const updated = createSupplier()
    mockRepo._setTxFindByIdResult(existing)
    mockRepo._setTxUpdateResult(updated)

    await useCase.execute({
      supplierId: existing.id,
      data: { companyName: 'Test' },
    })

    expect(mockUow._getTransactionCount()).toBe(1)
  })
})
