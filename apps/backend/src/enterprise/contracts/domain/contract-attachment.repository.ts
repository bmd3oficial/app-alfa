import type { AttachmentRepository } from '@/shared/domain/attachments'
import type {
  ContractAttachment,
  CreateContractAttachmentInput,
  ListContractAttachmentsOptions,
} from './contract-attachment.entity'

/**
 * Repository interface for contract attachments.
 * Extends the generic AttachmentRepository with contract-specific types.
 */
export type ContractAttachmentRepository = AttachmentRepository<
  ContractAttachment,
  CreateContractAttachmentInput,
  ListContractAttachmentsOptions
>
