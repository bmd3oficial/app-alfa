/**
 * Generic Attachment entity - base interface for all attachment types.
 *
 * Uses TypeScript generics to support different owner types (supplier, client, etc.)
 * while maintaining a consistent structure.
 */
export interface Attachment {
  id: number
  filename: string
  originalFilename: string
  filePath: string
  fileSize: number | null
  contentType: string | null
  uploadedAt: Date
}

/**
 * Input for creating an attachment record.
 */
export interface CreateAttachmentInput {
  filename: string
  originalFilename: string
  filePath: string
  fileSize: number
  contentType: string
}

/**
 * Options for listing attachments with pagination.
 */
export interface ListAttachmentsOptions {
  limit?: number
  offset?: number
}

/**
 * Result of listing attachments.
 */
export interface ListAttachmentsResult<T extends Attachment> {
  attachments: T[]
  total: number
}

/**
 * Configuration for a specific attachment type.
 * Used by generic use cases to customize behavior per entity type.
 */
export interface AttachmentConfig {
  /** Field name for owner ID (e.g., 'supplierId', 'clientId') */
  ownerIdField: string
  /** Subdirectory in storage (e.g., 'suppliers', 'clients') */
  storageSubdirectory: string
  /** Human-readable entity name for errors (e.g., 'Supplier', 'Client') */
  entityName: string
}
