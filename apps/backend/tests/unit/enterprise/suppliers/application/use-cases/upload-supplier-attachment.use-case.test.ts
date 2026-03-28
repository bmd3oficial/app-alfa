import { beforeEach, describe, expect, it } from 'bun:test'
import { UploadSupplierAttachmentUseCase } from '@/enterprise/suppliers/application/use-cases/upload-supplier-attachment.use-case'
import type {
  CreateSupplierAttachmentInput,
  ListSupplierAttachmentsOptions,
  SupplierAttachment,
} from '@/enterprise/suppliers/domain/supplier-attachment.entity'
import { NotFoundError } from '@/shared/errors/domain-error'
import {
  createSupplier,
  createSupplierAttachment,
  resetSupplierFactory,
} from '../../../../factories/supplier.factory'
import { createMockAttachmentRepository } from '../../../../mocks/attachment.repository.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockFileStorage } from '../../../../mocks/file-storage.mock'
import { createMockSupplierRepository } from '../../../../mocks/supplier.repository.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('UploadSupplierAttachmentUseCase', () => {
  const mockSupplierRepo = createMockSupplierRepository()
  const mockAttachmentRepo = createMockAttachmentRepository<
    SupplierAttachment,
    CreateSupplierAttachmentInput,
    ListSupplierAttachmentsOptions
  >()
  const mockFileStorage = createMockFileStorage()
  const mockUow = createMockUnitOfWork()
  const mockEventBus = createMockEventBus()
  let useCase: UploadSupplierAttachmentUseCase

  beforeEach(() => {
    mockSupplierRepo._reset()
    mockAttachmentRepo._reset()
    mockFileStorage._reset()
    mockUow._reset()
    mockEventBus._reset()
    resetSupplierFactory()
    useCase = new UploadSupplierAttachmentUseCase(
      mockSupplierRepo,
      mockAttachmentRepo,
      mockFileStorage,
      mockUow,
      mockEventBus
    )
  })

  it('uploads an attachment for an existing supplier', async () => {
    const supplier = createSupplier()
    const attachment = createSupplierAttachment({ supplierId: supplier.id })
    mockSupplierRepo._setFindByIdResult(supplier)
    mockSupplierRepo._setTxFindByIdResult(supplier)
    mockAttachmentRepo._setTxCreateResult(attachment)

    const file = new Blob(['test content'], { type: 'application/pdf' })
    const result = await useCase.execute({ supplierId: supplier.id, file })

    expect(result).toEqual(attachment)
    expect(mockFileStorage.upload).toHaveBeenCalledTimes(1)
    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
  })

  it('throws NotFoundError when supplier does not exist', async () => {
    mockSupplierRepo._setFindByIdResult(null)

    const file = new Blob(['test content'], { type: 'application/pdf' })

    await expect(useCase.execute({ supplierId: 999, file })).rejects.toBeInstanceOf(NotFoundError)
  })

  it('cleans up uploaded file if DB operation fails', async () => {
    const supplier = createSupplier()
    mockSupplierRepo._setFindByIdResult(supplier)
    mockSupplierRepo._setTxFindByIdResult(null) // simulate TOCTOU race

    const file = new Blob(['test content'], { type: 'application/pdf' })

    await expect(useCase.execute({ supplierId: supplier.id, file })).rejects.toBeInstanceOf(
      NotFoundError
    )

    expect(mockFileStorage.delete).toHaveBeenCalledTimes(1)
  })
})
