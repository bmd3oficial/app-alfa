import type {
  Attachment,
  AttachmentConfig,
  AttachmentRepository,
  CreateAttachmentInput,
  ListAttachmentsOptions,
} from '@/shared/domain/attachments'
import { createAttachmentUploadedEvent } from '@/shared/domain/attachments'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort, UploadResult } from '@/shared/domain/ports/file-storage.port'
import type { TransactionContext, UnitOfWork } from '@/shared/domain/unit-of-work'
import { NotFoundError } from '@/shared/errors/domain-error'

/**
 * Interface for checking if an owner entity exists.
 * Implemented by entity-specific repositories.
 *
 * Provides both transactional (txExists) and non-transactional (exists) methods.
 * The transactional method should be used within transactions to prevent TOCTOU races.
 */
export interface OwnerExistsChecker {
  /** Non-transactional existence check (for quick validation) */
  exists(id: number): Promise<boolean>
  /** Transactional existence check (prevents race conditions) */
  txExists(ctx: TransactionContext, id: number): Promise<boolean>
}

/**
 * Input for upload attachment use case.
 */
export interface UploadAttachmentInput {
  ownerId: number
  file: Blob
  description?: string
}

/**
 * Generic upload attachment use case with compensating transaction.
 *
 * Transaction flow:
 * 1. Verify owner exists
 * 2. Upload file to storage
 * 3. Create DB record (inside transaction)
 * 4. If DB fails, delete the uploaded file (compensating action)
 * 5. Publish domain event
 *
 * @typeParam TAttachment - The specific attachment entity type
 * @typeParam TCreateInput - The create input type (includes owner ID)
 * @typeParam TListOptions - The list options type (includes owner ID)
 */
export class UploadAttachmentUseCase<
  TAttachment extends Attachment,
  TCreateInput extends CreateAttachmentInput,
  TListOptions extends ListAttachmentsOptions,
> {
  constructor(
    private readonly ownerChecker: OwnerExistsChecker,
    private readonly attachmentRepository: AttachmentRepository<
      TAttachment,
      TCreateInput,
      TListOptions
    >,
    private readonly fileStorage: FileStoragePort,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus,
    private readonly config: AttachmentConfig,
    private readonly createInputFn: (ownerId: number, uploadResult: UploadResult) => TCreateInput
  ) {}

  async execute(input: UploadAttachmentInput): Promise<TAttachment> {
    // 1. Quick pre-check that owner exists (optimization, not for security)
    const ownerExists = await this.ownerChecker.exists(input.ownerId)
    if (!ownerExists) {
      throw new NotFoundError(this.config.entityName, String(input.ownerId))
    }

    // 2. Upload file to storage first
    const uploadResult = await this.fileStorage.upload(input.file, this.config.storageSubdirectory)

    try {
      // 3. Create DB record inside transaction with ownership re-check
      const attachment = await this.uow.transaction(async (ctx) => {
        // Re-verify owner exists INSIDE transaction to prevent TOCTOU race
        // (owner could be deleted between pre-check and DB insert)
        const ownerStillExists = await this.ownerChecker.txExists(ctx, input.ownerId)
        if (!ownerStillExists) {
          throw new NotFoundError(this.config.entityName, String(input.ownerId))
        }

        const createInput = this.createInputFn(input.ownerId, uploadResult)
        return this.attachmentRepository.txCreate(ctx, createInput)
      })

      // 4. Publish domain event (outside transaction - eventual consistency)
      await this.eventBus.publish(
        createAttachmentUploadedEvent(this.config.entityName.toLowerCase(), {
          attachmentId: attachment.id,
          ownerId: input.ownerId,
          ownerType: this.config.entityName.toLowerCase(),
          filename: uploadResult.filename,
          originalFilename: uploadResult.originalFilename,
          fileSize: uploadResult.fileSize,
          contentType: uploadResult.contentType,
        })
      )

      return attachment
    } catch (error) {
      // 5. Compensating action: delete uploaded file if DB operation failed
      // Wrap in try-catch to ensure original error is propagated even if cleanup fails
      try {
        await this.fileStorage.delete(uploadResult.filePath)
      } catch (cleanupError) {
        // Log cleanup failure but don't mask the original error
        console.error('[UploadAttachmentUseCase] Failed to cleanup file after error:', cleanupError)
      }
      throw error
    }
  }
}
