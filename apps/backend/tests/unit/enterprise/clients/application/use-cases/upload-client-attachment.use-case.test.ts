import { beforeEach, describe, expect, it } from 'bun:test'
import { UploadClientAttachmentUseCase } from '@/enterprise/clients/application/use-cases/upload-client-attachment.use-case'
import type {
  ClientAttachment,
  CreateClientAttachmentInput,
  ListClientAttachmentsOptions,
} from '@/enterprise/clients/domain/client-attachment.entity'
import { NotFoundError } from '@/shared/errors/domain-error'
import {
  createClient,
  createClientAttachment,
  resetClientFactory,
} from '../../../../factories/client.factory'
import { createMockAttachmentRepository } from '../../../../mocks/attachment.repository.mock'
import { createMockClientRepository } from '../../../../mocks/client.repository.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockFileStorage, DEFAULT_UPLOAD_RESULT } from '../../../../mocks/file-storage.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('UploadClientAttachmentUseCase', () => {
  const mockClientRepo = createMockClientRepository()
  const mockAttachmentRepo = createMockAttachmentRepository<
    ClientAttachment,
    CreateClientAttachmentInput,
    ListClientAttachmentsOptions
  >()
  const mockFileStorage = createMockFileStorage()
  const mockUow = createMockUnitOfWork()
  const mockEventBus = createMockEventBus()
  let useCase: UploadClientAttachmentUseCase

  beforeEach(() => {
    mockClientRepo._reset()
    mockAttachmentRepo._reset()
    mockFileStorage._reset()
    mockUow._reset()
    mockEventBus._reset()
    resetClientFactory()
    useCase = new UploadClientAttachmentUseCase(
      mockClientRepo,
      mockAttachmentRepo,
      mockFileStorage,
      mockUow,
      mockEventBus
    )
  })

  it('uploads an attachment for an existing client', async () => {
    const client = createClient()
    const attachment = createClientAttachment({ clientId: client.id })
    mockClientRepo._setFindByIdResult(client)
    mockClientRepo._setTxFindByIdResult(client)
    mockAttachmentRepo._setTxCreateResult(attachment)

    const file = new Blob(['test content'], { type: 'application/pdf' })
    const result = await useCase.execute({ clientId: client.id, file })

    expect(result).toEqual(attachment)
    expect(mockFileStorage.upload).toHaveBeenCalledTimes(1)
    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
  })

  it('throws NotFoundError when client does not exist', async () => {
    mockClientRepo._setFindByIdResult(null)

    const file = new Blob(['test content'], { type: 'application/pdf' })

    await expect(useCase.execute({ clientId: 999, file })).rejects.toBeInstanceOf(NotFoundError)
  })

  it('cleans up uploaded file if DB operation fails', async () => {
    const client = createClient()
    mockClientRepo._setFindByIdResult(client)
    mockClientRepo._setTxFindByIdResult(null) // simulate TOCTOU: client deleted between pre-check and tx

    const file = new Blob(['test content'], { type: 'application/pdf' })

    await expect(useCase.execute({ clientId: client.id, file })).rejects.toBeInstanceOf(
      NotFoundError
    )

    // File should have been cleaned up
    expect(mockFileStorage.delete).toHaveBeenCalledTimes(1)
  })
})
