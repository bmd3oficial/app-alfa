import { beforeEach, describe, expect, it } from 'bun:test'
import { DownloadClientAttachmentUseCase } from '@/enterprise/clients/application/use-cases/download-client-attachment.use-case'
import type {
  ClientAttachment,
  CreateClientAttachmentInput,
  ListClientAttachmentsOptions,
} from '@/enterprise/clients/domain/client-attachment.entity'
import { AttachmentNotFoundError, AttachmentOwnerMismatchError } from '@/shared/domain/attachments'
import { createClientAttachment, resetClientFactory } from '../../../../factories/client.factory'
import { createMockAttachmentRepository } from '../../../../mocks/attachment.repository.mock'
import { createMockFileStorage } from '../../../../mocks/file-storage.mock'

describe('DownloadClientAttachmentUseCase', () => {
  const mockAttachmentRepo = createMockAttachmentRepository<
    ClientAttachment,
    CreateClientAttachmentInput,
    ListClientAttachmentsOptions
  >()
  const mockFileStorage = createMockFileStorage()
  let useCase: DownloadClientAttachmentUseCase

  beforeEach(() => {
    mockAttachmentRepo._reset()
    mockFileStorage._reset()
    resetClientFactory()
    useCase = new DownloadClientAttachmentUseCase(mockAttachmentRepo, mockFileStorage)
  })

  it('downloads an attachment successfully', async () => {
    const attachment = createClientAttachment({ clientId: 1 })
    mockAttachmentRepo._setFindByIdResult(attachment)

    const result = await useCase.execute({ clientId: 1, attachmentId: attachment.id })

    expect(result.filename).toBe(attachment.originalFilename)
    expect(result.mimeType).toBe('application/pdf')
    expect(result.data).toBeInstanceOf(Buffer)
  })

  it('throws AttachmentNotFoundError when attachment does not exist', async () => {
    mockAttachmentRepo._setFindByIdResult(null)

    await expect(useCase.execute({ clientId: 1, attachmentId: 999 })).rejects.toBeInstanceOf(
      AttachmentNotFoundError
    )
  })

  it('throws AttachmentOwnerMismatchError when attachment belongs to another client', async () => {
    const attachment = createClientAttachment({ clientId: 2 })
    mockAttachmentRepo._setFindByIdResult(attachment)

    await expect(
      useCase.execute({ clientId: 1, attachmentId: attachment.id })
    ).rejects.toBeInstanceOf(AttachmentOwnerMismatchError)
  })

  it('throws AttachmentNotFoundError when file path is null', async () => {
    const attachment = createClientAttachment({ clientId: 1, filePath: null })
    mockAttachmentRepo._setFindByIdResult(attachment)

    await expect(
      useCase.execute({ clientId: 1, attachmentId: attachment.id })
    ).rejects.toBeInstanceOf(AttachmentNotFoundError)
  })

  it('returns application/octet-stream when contentType is null', async () => {
    const attachment = createClientAttachment({ clientId: 1, contentType: null })
    mockAttachmentRepo._setFindByIdResult(attachment)

    const result = await useCase.execute({ clientId: 1, attachmentId: attachment.id })

    expect(result.mimeType).toBe('application/octet-stream')
  })
})
