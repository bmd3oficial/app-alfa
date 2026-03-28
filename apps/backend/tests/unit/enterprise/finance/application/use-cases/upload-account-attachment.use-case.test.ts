import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { UploadAccountAttachmentUseCase } from '@/enterprise/finance/application/use-cases/upload-account-attachment.use-case'
import { AccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'
import {
  createAccount,
  createAccountAttachment,
  resetAccountFactory,
  resetAttachmentFactory,
} from '../../../../factories/account.factory'
import { createMockAccountRepository } from '../../../../mocks/account.repository.mock'
import { createMockFileStorage, DEFAULT_UPLOAD_RESULT } from '../../../../mocks/file-storage.mock'

describe('UploadAccountAttachmentUseCase', () => {
  let useCase: UploadAccountAttachmentUseCase
  let mockRepo: ReturnType<typeof createMockAccountRepository>
  let mockFileStorage: ReturnType<typeof createMockFileStorage>

  // Helper to create a mock Blob/File
  function createMockBlob(name = 'invoice.pdf', type = 'application/pdf', size = 2048): Blob {
    const content = new ArrayBuffer(size)
    const file = new File([content], name, { type })
    return file
  }

  beforeEach(() => {
    resetAccountFactory()
    resetAttachmentFactory()
    mockRepo = createMockAccountRepository()
    mockFileStorage = createMockFileStorage()
    useCase = new UploadAccountAttachmentUseCase(mockRepo, mockFileStorage)
  })

  it('should upload attachment for existing account', async () => {
    const account = createAccount({ id: 1 })
    const attachment = createAccountAttachment({ id: 1, accountId: 1 })
    mockRepo._setFindByIdResult(account)
    mockRepo._setCreateAttachmentResult(attachment)

    const file = createMockBlob()
    const result = await useCase.execute({
      accountId: 1,
      file,
    })

    expect(result).toEqual(attachment)
    expect(mockRepo.findById).toHaveBeenCalledTimes(1)
    expect(mockFileStorage.upload).toHaveBeenCalledTimes(1)
    expect(mockRepo.createAttachment).toHaveBeenCalledTimes(1)
  })

  it('should throw AccountNotFoundError when account does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    const file = createMockBlob()
    await expect(
      useCase.execute({
        accountId: 999,
        file,
      })
    ).rejects.toThrow(AccountNotFoundError)

    // File should NOT be uploaded if account doesn't exist
    expect(mockFileStorage.upload).not.toHaveBeenCalled()
  })

  it('should pass file to FileStoragePort with finance subdirectory', async () => {
    const account = createAccount({ id: 5 })
    const attachment = createAccountAttachment({ id: 1, accountId: 5 })
    mockRepo._setFindByIdResult(account)
    mockRepo._setCreateAttachmentResult(attachment)

    const file = createMockBlob()
    await useCase.execute({
      accountId: 5,
      file,
    })

    const uploadCall = (mockFileStorage.upload as ReturnType<typeof mock>).mock.calls[0]
    expect(uploadCall[1]).toBe('finance')
  })

  it('should pass upload result fields to createAttachment', async () => {
    const account = createAccount({ id: 5 })
    const attachment = createAccountAttachment({ id: 1, accountId: 5 })
    mockRepo._setFindByIdResult(account)
    mockRepo._setCreateAttachmentResult(attachment)

    const file = createMockBlob()
    await useCase.execute({
      accountId: 5,
      file,
    })

    const callArgs = (mockRepo.createAttachment as Function).mock.calls[0]
    expect(callArgs[0]).toMatchObject({
      accountId: 5,
      filename: DEFAULT_UPLOAD_RESULT.filename,
      originalFilename: DEFAULT_UPLOAD_RESULT.originalFilename,
      fileSize: DEFAULT_UPLOAD_RESULT.fileSize,
      contentType: DEFAULT_UPLOAD_RESULT.contentType,
    })
  })

  it('should cleanup file via FileStoragePort on database error', async () => {
    const account = createAccount({ id: 1 })
    mockRepo._setFindByIdResult(account)

    const dbError = new Error('Database connection failed')
    mockRepo.createAttachment = mock(async () => {
      throw dbError
    })

    const file = createMockBlob()
    await expect(
      useCase.execute({
        accountId: 1,
        file,
      })
    ).rejects.toThrow('Database connection failed')

    // Verify cleanup was attempted via FileStoragePort.delete
    expect(mockFileStorage.delete).toHaveBeenCalled()
    const deletedPaths = mockFileStorage._getDeletedPaths()
    expect(deletedPaths.length).toBe(1)
  })

  it('should not throw if file cleanup fails after DB error', async () => {
    const account = createAccount({ id: 1 })
    mockRepo._setFindByIdResult(account)

    const dbError = new Error('Database connection failed')
    mockRepo.createAttachment = mock(async () => {
      throw dbError
    })

    // Make delete also fail
    mockFileStorage._setDeleteShouldThrow(true, new Error('Delete failed'))

    const file = createMockBlob()
    // Should still throw the original DB error, not the delete error
    await expect(
      useCase.execute({
        accountId: 1,
        file,
      })
    ).rejects.toThrow('Database connection failed')
  })
})
