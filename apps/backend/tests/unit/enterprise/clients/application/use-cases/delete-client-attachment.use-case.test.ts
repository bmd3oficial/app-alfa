import { beforeEach, describe, expect, it } from 'bun:test'
import { DeleteClientAttachmentUseCase } from '@/enterprise/clients/application/use-cases/delete-client-attachment.use-case'
import type {
  ClientAttachment,
  CreateClientAttachmentInput,
  ListClientAttachmentsOptions,
} from '@/enterprise/clients/domain/client-attachment.entity'
import { AttachmentNotFoundError, AttachmentOwnerMismatchError } from '@/shared/domain/attachments'
import { createClientAttachment, resetClientFactory } from '../../../../factories/client.factory'
import { createMockAttachmentRepository } from '../../../../mocks/attachment.repository.mock'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockFileStorage } from '../../../../mocks/file-storage.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('DeleteClientAttachmentUseCase', () => {
  const mockAttachmentRepo = createMockAttachmentRepository<
    ClientAttachment,
    CreateClientAttachmentInput,
    ListClientAttachmentsOptions
  >()
  const mockFileStorage = createMockFileStorage()
  const mockUow = createMockUnitOfWork()
  const mockEventBus = createMockEventBus()
  let useCase: DeleteClientAttachmentUseCase

  beforeEach(() => {
    mockAttachmentRepo._reset()
    mockFileStorage._reset()
    mockUow._reset()
    mockEventBus._reset()
    resetClientFactory()
    useCase = new DeleteClientAttachmentUseCase(
      mockAttachmentRepo,
      mockFileStorage,
      mockUow,
      mockEventBus
    )
  })

  it('deletes an attachment successfully', async () => {
    const attachment = createClientAttachment({ clientId: 1 })
    mockAttachmentRepo._setFindByIdResult(attachment)
    mockAttachmentRepo._setTxDeleteResult(true)

    const result = await useCase.execute({ clientId: 1, attachmentId: attachment.id })

    expect(result).toEqual({ deleted: true })
    expect(mockFileStorage.delete).toHaveBeenCalledTimes(1)
    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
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

  it('still returns success even if file deletion fails', async () => {
    const attachment = createClientAttachment({ clientId: 1 })
    mockAttachmentRepo._setFindByIdResult(attachment)
    mockAttachmentRepo._setTxDeleteResult(true)
    mockFileStorage._setDeleteShouldThrow(true)

    const result = await useCase.execute({ clientId: 1, attachmentId: attachment.id })

    expect(result).toEqual({ deleted: true })
  })
})
