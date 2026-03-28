import {
  type DownloadAttachmentResult,
  DownloadAttachmentUseCase,
} from '@/shared/application/use-cases/download-attachment.use-case'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import { CONTRACT_ATTACHMENT_CONFIG } from '../../domain/attachments/contract-attachment.config'
import type {
  ContractAttachment,
  CreateContractAttachmentInput,
  ListContractAttachmentsOptions,
} from '../../domain/contract-attachment.entity'
import type { ContractAttachmentRepository } from '../../domain/contract-attachment.repository'

/**
 * Input for download contract attachment use case.
 */
export interface DownloadContractAttachmentInput {
  contractId: number
  attachmentId: number
}

/**
 * Result type for download contract attachment.
 */
export type DownloadContractAttachmentResult = DownloadAttachmentResult

/**
 * Contract-specific download attachment use case.
 * Wraps the generic DownloadAttachmentUseCase with contract-specific configuration.
 */
export class DownloadContractAttachmentUseCase {
  private readonly genericUseCase: DownloadAttachmentUseCase<
    ContractAttachment,
    CreateContractAttachmentInput,
    ListContractAttachmentsOptions
  >

  constructor(repository: ContractAttachmentRepository, fileStorage: FileStoragePort) {
    // Function to extract owner ID from contract attachment
    const getOwnerIdFn = (attachment: ContractAttachment): number => attachment.contractId

    this.genericUseCase = new DownloadAttachmentUseCase(
      repository,
      fileStorage,
      CONTRACT_ATTACHMENT_CONFIG,
      getOwnerIdFn
    )
  }

  async execute(input: DownloadContractAttachmentInput): Promise<DownloadContractAttachmentResult> {
    return this.genericUseCase.execute({
      ownerId: input.contractId,
      attachmentId: input.attachmentId,
    })
  }
}
