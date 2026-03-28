import { beforeEach, describe, expect, it } from 'bun:test'
import { DeleteSupplierAttachmentUseCase } from '@/enterprise/suppliers/application/use-cases/delete-supplier-attachment.use-case'
import type {
  CreateSupplierAttachmentInput,
  ListSupplierAttachmentsOptions,
  SupplierAttachment,
} from '@/enterprise/suppliers/domain/supplier-attachment.entity'
import { AttachmentNotFoundError, AttachmentOwnerMismatchError } from '@/shared/domain/attachments'
import {
  createSupplierAttachment,
  resetSupplierFactory,
} from '../../../../factories/supplier.factory'
import { createMockAttachmentRepository } from '../../../../mocks/attachment.repository.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockFileStorage } from '../../../../mocks/file-storage.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('DeleteSupplierAttachmentUseCase', () => {
  const mockAttachmentRepo = createMockAttachmentRepository<
    SupplierAttachment,
    CreateSupplierAttachmentInput,
    ListSupplierAttachmentsOptions
  >()
  const mockFileStorage = createMockFileStorage()
  const mockUow = createMockUnitOfWork()
  const mockEventBus = createMockEventBus()
  let useCase: DeleteSupplierAttachmentUseCase

  beforeEach(() => {
    mockAttachmentRepo._reset()
    mockFileStorage._reset()
    mockUow._reset()
    mockEventBus._reset()
    resetSupplierFactory()
    useCase = new DeleteSupplierAttachmentUseCase(
      mockAttachmentRepo,
      mockFileStorage,
      mockUow,
      mockEventBus
    )
  })

  it('deletes an attachment successfully', async () => {
    const attachment = createSupplierAttachment({ supplierId: 1 })
    mockAttachmentRepo._setFindByIdResult(attachment)
    mockAttachmentRepo._setTxDeleteResult(true)

    const result = await useCase.execute({ supplierId: 1, attachmentId: attachment.id })

    expect(result).toEqual({ deleted: true })
    expect(mockFileStorage.delete).toHaveBeenCalledTimes(1)
    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
  })

  it('throws AttachmentNotFoundError when attachment does not exist', async () => {
    mockAttachmentRepo._setFindByIdResult(null)

    await expect(useCase.execute({ supplierId: 1, attachmentId: 999 })).rejects.toBeInstanceOf(
      AttachmentNotFoundError
    )
  })

  it('throws AttachmentOwnerMismatchError when attachment belongs to another supplier', async () => {
    const attachment = createSupplierAttachment({ supplierId: 2 })
    mockAttachmentRepo._setFindByIdResult(attachment)

    await expect(
      useCase.execute({ supplierId: 1, attachmentId: attachment.id })
    ).rejects.toBeInstanceOf(AttachmentOwnerMismatchError)
  })

  it('still returns success even if file deletion fails', async () => {
    const attachment = createSupplierAttachment({ supplierId: 1 })
    mockAttachmentRepo._setFindByIdResult(attachment)
    mockAttachmentRepo._setTxDeleteResult(true)
    mockFileStorage._setDeleteShouldThrow(true)

    const result = await useCase.execute({ supplierId: 1, attachmentId: attachment.id })

    expect(result).toEqual({ deleted: true })
  })
})
