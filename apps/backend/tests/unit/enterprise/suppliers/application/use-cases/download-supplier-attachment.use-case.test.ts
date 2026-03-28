import { beforeEach, describe, expect, it } from 'bun:test'
import { DownloadSupplierAttachmentUseCase } from '@/enterprise/suppliers/application/use-cases/download-supplier-attachment.use-case'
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
import { createMockFileStorage } from '../../../../mocks/file-storage.mock'

describe('DownloadSupplierAttachmentUseCase', () => {
  const mockAttachmentRepo = createMockAttachmentRepository<
    SupplierAttachment,
    CreateSupplierAttachmentInput,
    ListSupplierAttachmentsOptions
  >()
  const mockFileStorage = createMockFileStorage()
  let useCase: DownloadSupplierAttachmentUseCase

  beforeEach(() => {
    mockAttachmentRepo._reset()
    mockFileStorage._reset()
    resetSupplierFactory()
    useCase = new DownloadSupplierAttachmentUseCase(mockAttachmentRepo, mockFileStorage)
  })

  it('downloads an attachment successfully', async () => {
    const attachment = createSupplierAttachment({ supplierId: 1 })
    mockAttachmentRepo._setFindByIdResult(attachment)

    const result = await useCase.execute({ supplierId: 1, attachmentId: attachment.id })

    expect(result.filename).toBe(attachment.originalFilename)
    expect(result.mimeType).toBe('application/pdf')
    expect(result.data).toBeInstanceOf(Buffer)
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

  it('throws AttachmentNotFoundError when file path is null', async () => {
    const attachment = createSupplierAttachment({ supplierId: 1, filePath: null })
    mockAttachmentRepo._setFindByIdResult(attachment)

    await expect(
      useCase.execute({ supplierId: 1, attachmentId: attachment.id })
    ).rejects.toBeInstanceOf(AttachmentNotFoundError)
  })

  it('returns application/octet-stream when contentType is null', async () => {
    const attachment = createSupplierAttachment({ supplierId: 1, contentType: null })
    mockAttachmentRepo._setFindByIdResult(attachment)

    const result = await useCase.execute({ supplierId: 1, attachmentId: attachment.id })

    expect(result.mimeType).toBe('application/octet-stream')
  })
})
