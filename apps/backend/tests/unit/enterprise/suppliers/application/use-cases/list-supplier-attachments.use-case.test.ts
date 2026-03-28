import { beforeEach, describe, expect, it } from 'bun:test'
import { ListSupplierAttachmentsUseCase } from '@/enterprise/suppliers/application/use-cases/list-supplier-attachments.use-case'
import type {
  CreateSupplierAttachmentInput,
  ListSupplierAttachmentsOptions,
  SupplierAttachment,
} from '@/enterprise/suppliers/domain/supplier-attachment.entity'
import {
  createSupplierAttachment,
  resetSupplierFactory,
} from '../../../../factories/supplier.factory'
import { createMockAttachmentRepository } from '../../../../mocks/attachment.repository.mock'

describe('ListSupplierAttachmentsUseCase', () => {
  const mockAttachmentRepo = createMockAttachmentRepository<
    SupplierAttachment,
    CreateSupplierAttachmentInput,
    ListSupplierAttachmentsOptions
  >()
  let useCase: ListSupplierAttachmentsUseCase

  beforeEach(() => {
    mockAttachmentRepo._reset()
    resetSupplierFactory()
    useCase = new ListSupplierAttachmentsUseCase(mockAttachmentRepo)
  })

  it('returns attachments for a supplier', async () => {
    const attachments = [
      createSupplierAttachment({ supplierId: 1 }),
      createSupplierAttachment({ supplierId: 1 }),
    ]
    mockAttachmentRepo._setFindByOwnerResult({ attachments, total: 2 })

    const result = await useCase.execute({ supplierId: 1 })

    expect(result.attachments).toEqual(attachments)
    expect(result.total).toBe(2)
  })

  it('passes pagination options through', async () => {
    mockAttachmentRepo._setFindByOwnerResult({ attachments: [], total: 0 })

    await useCase.execute({ supplierId: 1, limit: 10, offset: 5 })

    expect(mockAttachmentRepo.findByOwner).toHaveBeenCalledWith({
      supplierId: 1,
      limit: 10,
      offset: 5,
    })
  })

  it('uses default limit and offset when not provided', async () => {
    mockAttachmentRepo._setFindByOwnerResult({ attachments: [], total: 0 })

    await useCase.execute({ supplierId: 1 })

    expect(mockAttachmentRepo.findByOwner).toHaveBeenCalledWith({
      supplierId: 1,
      limit: 50,
      offset: 0,
    })
  })
})
