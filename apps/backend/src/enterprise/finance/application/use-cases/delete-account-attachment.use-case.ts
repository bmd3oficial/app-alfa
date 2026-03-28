import type { AccountRepository } from '@/enterprise/finance/domain/account.repository'
import {
  AccountNotFoundError,
  AttachmentNotFoundError,
} from '@/enterprise/finance/domain/errors/account.errors'

export interface DeleteAccountAttachmentInput {
  accountId: number
  attachmentId: number
}

export class DeleteAccountAttachmentUseCase {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(input: DeleteAccountAttachmentInput) {
    const account = await this.accountRepository.findById(input.accountId)
    if (!account) {
      throw new AccountNotFoundError(input.accountId)
    }

    const attachment = await this.accountRepository.findAttachmentById(input.attachmentId)
    if (!attachment || attachment.accountId !== input.accountId) {
      throw new AttachmentNotFoundError(input.attachmentId)
    }

    const deleted = await this.accountRepository.deleteAttachment(input.attachmentId)
    return { deleted, attachmentId: input.attachmentId, filePath: attachment.filePath }
  }
}
