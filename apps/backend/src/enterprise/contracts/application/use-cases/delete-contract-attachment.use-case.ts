import {
  type DeleteAttachmentResult,
  DeleteAttachmentUseCase,
} from '@/shared/application/use-cases/delete-attachment.use-case'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { CONTRACT_ATTACHMENT_CONFIG } from '../../domain/attachments/contract-attachment.config'
import type {
  ContractAttachment,
  CreateContractAttachmentInput,
  ListContractAttachmentsOptions,
} from '../../domain/contract-attachment.entity'
import type { ContractAttachmentRepository } from '../../domain/contract-attachment.repository'

/**
 * Input for delete contract attachment use case.
 */
export interface DeleteContractAttachmentInput {
  contractId: number
  attachmentId: number
}

/**
 * Contract-specific delete attachment use case.
 * Wraps the generic DeleteAttachmentUseCase with contract-specific configuration.
 */
export class DeleteContractAttachmentUseCase {
  private readonly genericUseCase: DeleteAttachmentUseCase<
    ContractAttachment,
    CreateContractAttachmentInput,
    ListContractAttachmentsOptions
  >

  constructor(
    repository: ContractAttachmentRepository,
    fileStorage: FileStoragePort,
    uow: UnitOfWork,
    eventBus: EventBus
  ) {
    // Function to extract owner ID from contract attachment
    const getOwnerIdFn = (attachment: ContractAttachment): number => attachment.contractId

    this.genericUseCase = new DeleteAttachmentUseCase(
      repository,
      fileStorage,
      uow,
      eventBus,
      CONTRACT_ATTACHMENT_CONFIG,
      getOwnerIdFn
    )
  }

  async execute(input: DeleteContractAttachmentInput): Promise<DeleteAttachmentResult> {
    return this.genericUseCase.execute({
      ownerId: input.contractId,
      attachmentId: input.attachmentId,
    })
  }
}
