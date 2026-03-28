import type { AttachmentConfig } from '@/shared/domain/attachments'

/**
 * Configuration for contract attachments.
 * Used by upload, download, and delete use cases.
 *
 * Centralizes attachment configuration to maintain DRY principle.
 */
export const CONTRACT_ATTACHMENT_CONFIG: AttachmentConfig = {
  ownerIdField: 'contractId',
  storageSubdirectory: 'contracts',
  entityName: 'Contract',
} as const
