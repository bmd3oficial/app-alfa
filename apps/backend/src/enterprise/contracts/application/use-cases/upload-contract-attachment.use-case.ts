import {
  type OwnerExistsChecker,
  UploadAttachmentUseCase,
} from '@/shared/application/use-cases/upload-attachment.use-case'
import { MAX_ATTACHMENT_FILE_SIZE_BYTES } from '@/shared/domain/constants'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort, UploadResult } from '@/shared/domain/ports/file-storage.port'
import type { TransactionContext, UnitOfWork } from '@/shared/domain/unit-of-work'
import { CONTRACT_ATTACHMENT_CONFIG } from '../../domain/attachments/contract-attachment.config'
import type { ContractRepository } from '../../domain/contract.repository'
import type {
  ContractAttachment,
  CreateContractAttachmentInput,
  ListContractAttachmentsOptions,
} from '../../domain/contract-attachment.entity'
import type { ContractAttachmentRepository } from '../../domain/contract-attachment.repository'
import { AttachmentTooLargeError } from '../../domain/errors/contract.errors'
import { createContractId } from '../../domain/value-objects/contract-id'

/**
 * Input for upload contract attachment use case.
 */
export interface UploadContractAttachmentInput {
  contractId: number
  file: Blob
  description?: string
}

/**
 * Contract-specific upload attachment use case.
 * Wraps the generic UploadAttachmentUseCase with contract-specific configuration.
 */
export class UploadContractAttachmentUseCase {
  private readonly genericUseCase: UploadAttachmentUseCase<
    ContractAttachment,
    CreateContractAttachmentInput,
    ListContractAttachmentsOptions
  >

  constructor(
    contractRepository: ContractRepository,
    attachmentRepository: ContractAttachmentRepository,
    fileStorage: FileStoragePort,
    uow: UnitOfWork,
    eventBus: EventBus
  ) {
    // Adapter to make ContractRepository implement OwnerExistsChecker
    const ownerChecker: OwnerExistsChecker = {
      exists: async (id: number) => {
        const contractId = createContractId(id)
        const contract = await contractRepository.findById(contractId)
        return contract !== null
      },
      txExists: async (ctx: TransactionContext, id: number) => {
        const contractId = createContractId(id)
        const contract = await contractRepository.txFindById(ctx, contractId)
        return contract !== null
      },
    }

    // Function to create contract-specific input from upload result
    const createInputFn = (
      ownerId: number,
      uploadResult: UploadResult
    ): CreateContractAttachmentInput => ({
      contractId: ownerId,
      filename: uploadResult.filename,
      originalFilename: uploadResult.originalFilename,
      filePath: uploadResult.filePath,
      fileSize: uploadResult.fileSize,
      contentType: uploadResult.contentType,
    })

    this.genericUseCase = new UploadAttachmentUseCase(
      ownerChecker,
      attachmentRepository,
      fileStorage,
      uow,
      eventBus,
      CONTRACT_ATTACHMENT_CONFIG,
      createInputFn
    )
  }

  async execute(input: UploadContractAttachmentInput): Promise<ContractAttachment> {
    // Validate file size
    if (input.file.size > MAX_ATTACHMENT_FILE_SIZE_BYTES) {
      throw new AttachmentTooLargeError(MAX_ATTACHMENT_FILE_SIZE_BYTES)
    }

    return this.genericUseCase.execute({
      ownerId: input.contractId,
      file: input.file,
      description: input.description,
    })
  }
}
