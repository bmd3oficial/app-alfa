import { beforeEach, describe, expect, it } from 'bun:test'
import { ListAccountAttachmentsUseCase } from '@/enterprise/finance/application/use-cases/list-account-attachments.use-case'
import { AccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'
import {
  createAccount,
  createAccountAttachment,
  resetAccountFactory,
  resetAttachmentFactory,
} from '../../../../factories/account.factory'
import { createMockAccountRepository } from '../../../../mocks/account.repository.mock'

describe('ListAccountAttachmentsUseCase', () => {
  let useCase: ListAccountAttachmentsUseCase
  let mockRepo: ReturnType<typeof createMockAccountRepository>

  beforeEach(() => {
    resetAccountFactory()
    resetAttachmentFactory()
    mockRepo = createMockAccountRepository()
    useCase = new ListAccountAttachmentsUseCase(mockRepo)
  })

  it('should return attachments for existing account', async () => {
    const account = createAccount({ id: 1 })
    const attachments = [
      createAccountAttachment({ id: 1, accountId: 1 }),
      createAccountAttachment({ id: 2, accountId: 1 }),
    ]
    mockRepo._setFindByIdResult(account)
    mockRepo._setFindAttachmentsByAccountIdResult(attachments)

    const result = await useCase.execute({ accountId: 1 })

    expect(result).toEqual(attachments)
    expect(mockRepo.findById).toHaveBeenCalledTimes(1)
    expect(mockRepo.findAttachmentsByAccountId).toHaveBeenCalledTimes(1)
  })

  it('should throw AccountNotFoundError when account does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ accountId: 999 })).rejects.toThrow(AccountNotFoundError)
  })

  it('should return empty array when no attachments exist', async () => {
    const account = createAccount({ id: 1 })
    mockRepo._setFindByIdResult(account)
    mockRepo._setFindAttachmentsByAccountIdResult([])

    const result = await useCase.execute({ accountId: 1 })

    expect(result).toEqual([])
  })
})
