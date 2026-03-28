import { beforeEach, describe, expect, it } from 'bun:test'
import { ListClientAttachmentsUseCase } from '@/enterprise/clients/application/use-cases/list-client-attachments.use-case'
import type {
  ClientAttachment,
  CreateClientAttachmentInput,
  ListClientAttachmentsOptions,
} from '@/enterprise/clients/domain/client-attachment.entity'
import { createClientAttachment, resetClientFactory } from '../../../../factories/client.factory'
import { createMockAttachmentRepository } from '../../../../mocks/attachment.repository.mock'

describe('ListClientAttachmentsUseCase', () => {
  const mockAttachmentRepo = createMockAttachmentRepository<
    ClientAttachment,
    CreateClientAttachmentInput,
    ListClientAttachmentsOptions
  >()
  let useCase: ListClientAttachmentsUseCase

  beforeEach(() => {
    mockAttachmentRepo._reset()
    resetClientFactory()
    useCase = new ListClientAttachmentsUseCase(mockAttachmentRepo)
  })

  it('returns attachments for a client', async () => {
    const attachments = [
      createClientAttachment({ clientId: 1 }),
      createClientAttachment({ clientId: 1 }),
    ]
    mockAttachmentRepo._setFindByOwnerResult({ attachments, total: 2 })

    const result = await useCase.execute({ clientId: 1 })

    expect(result.attachments).toEqual(attachments)
    expect(result.total).toBe(2)
  })

  it('passes pagination options through', async () => {
    mockAttachmentRepo._setFindByOwnerResult({ attachments: [], total: 0 })

    await useCase.execute({ clientId: 1, limit: 10, offset: 5 })

    expect(mockAttachmentRepo.findByOwner).toHaveBeenCalledWith({
      clientId: 1,
      limit: 10,
      offset: 5,
    })
  })

  it('uses default limit and offset when not provided', async () => {
    mockAttachmentRepo._setFindByOwnerResult({ attachments: [], total: 0 })

    await useCase.execute({ clientId: 1 })

    expect(mockAttachmentRepo.findByOwner).toHaveBeenCalledWith({
      clientId: 1,
      limit: 50,
      offset: 0,
    })
  })
})
