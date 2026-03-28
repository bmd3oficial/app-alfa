import { beforeEach, describe, expect, it } from 'bun:test'
import { DeleteAccountAttachmentUseCase } from '@/enterprise/finance/application/use-cases/delete-account-attachment.use-case'
import {
  AccountNotFoundError,
  AttachmentNotFoundError,
} from '@/enterprise/finance/domain/errors/account.errors'
import {
  createAccount,
  createAccountAttachment,
  resetAccountFactory,
  resetAttachmentFactory,
} from '../../../../factories/account.factory'
import { createMockAccountRepository } from '../../../../mocks/account.repository.mock'

describe('DeleteAccountAttachmentUseCase', () => {
  let useCase: DeleteAccountAttachmentUseCase
  let mockRepo: ReturnType<typeof createMockAccountRepository>

  beforeEach(() => {
    resetAccountFactory()
    resetAttachmentFactory()
    mockRepo = createMockAccountRepository()
    useCase = new DeleteAccountAttachmentUseCase(mockRepo)
  })

  it('should delete attachment successfully', async () => {
    const account = createAccount({ id: 1 })
    const attachment = createAccountAttachment({
      id: 10,
      accountId: 1,
      filePath: '/uploads/finance/test.pdf',
    })
    mockRepo._setFindByIdResult(account)
    mockRepo._setFindAttachmentByIdResult(attachment)
    mockRepo._setDeleteAttachmentResult(true)

    const result = await useCase.execute({ accountId: 1, attachmentId: 10 })

    expect(result).toEqual({
      deleted: true,
      attachmentId: 10,
      filePath: '/uploads/finance/test.pdf',
    })
    expect(mockRepo.findById).toHaveBeenCalledTimes(1)
    expect(mockRepo.findAttachmentById).toHaveBeenCalledTimes(1)
    expect(mockRepo.deleteAttachment).toHaveBeenCalledTimes(1)
  })

  it('should throw AccountNotFoundError when account does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ accountId: 999, attachmentId: 1 })).rejects.toThrow(
      AccountNotFoundError
    )
  })

  it('should throw AttachmentNotFoundError when attachment does not exist', async () => {
    const account = createAccount({ id: 1 })
    mockRepo._setFindByIdResult(account)
    mockRepo._setFindAttachmentByIdResult(null)

    await expect(useCase.execute({ accountId: 1, attachmentId: 999 })).rejects.toThrow(
      AttachmentNotFoundError
    )
  })

  it('should throw AttachmentNotFoundError when attachment belongs to different account', async () => {
    const account = createAccount({ id: 1 })
    const attachment = createAccountAttachment({ id: 10, accountId: 2 })
    mockRepo._setFindByIdResult(account)
    mockRepo._setFindAttachmentByIdResult(attachment)

    await expect(useCase.execute({ accountId: 1, attachmentId: 10 })).rejects.toThrow(
      AttachmentNotFoundError
    )
  })

  it('should return filePath for cleanup', async () => {
    const account = createAccount({ id: 1 })
    const attachment = createAccountAttachment({
      id: 5,
      accountId: 1,
      filePath: '/uploads/finance/important-doc.pdf',
    })
    mockRepo._setFindByIdResult(account)
    mockRepo._setFindAttachmentByIdResult(attachment)
    mockRepo._setDeleteAttachmentResult(true)

    const result = await useCase.execute({ accountId: 1, attachmentId: 5 })

    expect(result.filePath).toBe('/uploads/finance/important-doc.pdf')
  })
})
