import type { AccountRepository } from '@/enterprise/finance/domain/account.repository'
import { AccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'

export interface UploadAccountAttachmentInput {
  accountId: number
  file: Blob
}

export class UploadAccountAttachmentUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly fileStorage: FileStoragePort
  ) {}

  async execute(input: UploadAccountAttachmentInput) {
    const account = await this.accountRepository.findById(input.accountId)
    if (!account) {
      throw new AccountNotFoundError(input.accountId)
    }

    // Upload file via FileStoragePort
    const uploadResult = await this.fileStorage.upload(input.file, 'finance')

    // Create attachment record with compensating transaction
    // If DB insert fails, cleanup the orphaned file
    try {
      return await this.accountRepository.createAttachment({
        accountId: input.accountId,
        filename: uploadResult.filename,
        originalFilename: uploadResult.originalFilename,
        filePath: uploadResult.filePath,
        fileSize: uploadResult.fileSize,
        contentType: uploadResult.contentType,
      })
    } catch (error) {
      // Compensating action: cleanup orphaned file on DB failure
      try {
        await this.fileStorage.delete(uploadResult.filePath)
      } catch {
        console.error(`Failed to cleanup orphaned file: ${uploadResult.filePath}`)
      }
      throw error
    }
  }
}
