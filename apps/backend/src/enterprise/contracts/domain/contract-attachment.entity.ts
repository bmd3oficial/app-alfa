import type {
  Attachment,
  CreateAttachmentInput,
  ListAttachmentsOptions,
  ListAttachmentsResult,
} from '@/shared/domain/attachments'

/**
 * Contract Attachment domain entity.
 * Extends the generic Attachment with contract-specific owner field.
 */
export interface ContractAttachment extends Attachment {
  contractId: number
}

/**
 * Input for creating a contract attachment.
 * Extends generic input with contract-specific owner field.
 */
export interface CreateContractAttachmentInput extends CreateAttachmentInput {
  contractId: number
}

/**
 * Options for listing contract attachments.
 * Extends generic options with contract-specific owner field.
 */
export interface ListContractAttachmentsOptions extends ListAttachmentsOptions {
  contractId: number
}

/**
 * Result of listing contract attachments.
 */
export type ListContractAttachmentsResult = ListAttachmentsResult<ContractAttachment>
