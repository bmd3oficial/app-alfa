import type {
  Attachment,
  AttachmentConfig,
  AttachmentRepository,
  CreateAttachmentInput,
  ListAttachmentsOptions,
} from '@/shared/domain/attachments'
import {
  AttachmentNotFoundError,
  AttachmentOwnerMismatchError,
  createAttachmentDeletedEvent,
} from '@/shared/domain/attachments'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

/**
 * Input for delete attachment use case.
 */
export interface DeleteAttachmentInput {
  ownerId: number
  attachmentId: number
}

/**
 * Result of delete attachment use case.
 */
export interface DeleteAttachmentResult {
  deleted: boolean
}

/**
 * Generic delete attachment use case.
 *
 * Order of operations (for data integrity):
 * 1. Find attachment and verify ownership
 * 2. Delete DB record (inside transaction)
 * 3. Delete file from storage (after successful DB deletion)
 * 4. Publish domain event
 *
 * Note: If file deletion fails after DB deletion, we log it but don't rollback
 * (orphaned files are less problematic than orphaned DB records)
 *
 * @typeParam TAttachment - The specific attachment entity type
 * @typeParam TCreateInput - The create input type (includes owner ID)
 * @typeParam TListOptions - The list options type (includes owner ID)
 */
export class DeleteAttachmentUseCase<
  TAttachment extends Attachment,
  TCreateInput extends CreateAttachmentInput,
  TListOptions extends ListAttachmentsOptions,
> {
  constructor(
    private readonly attachmentRepository: AttachmentRepository<
      TAttachment,
      TCreateInput,
      TListOptions
    >,
    private readonly fileStorage: FileStoragePort,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus,
    private readonly config: AttachmentConfig,
    private readonly getOwnerIdFn: (attachment: TAttachment) => number
  ) {}

  async execute(input: DeleteAttachmentInput): Promise<DeleteAttachmentResult> {
    // 1. Find and verify ownership
    const attachment = await this.attachmentRepository.findById(input.attachmentId)
    if (!attachment) {
      throw new AttachmentNotFoundError(this.config.entityName, input.attachmentId)
    }

    // Get owner ID from the attachment using the provided function
    const attachmentOwnerId = this.getOwnerIdFn(attachment)
    if (attachmentOwnerId !== input.ownerId) {
      throw new AttachmentOwnerMismatchError(
        this.config.entityName,
        input.attachmentId,
        input.ownerId
      )
    }

    const filePath = attachment.filePath
    const filename = attachment.originalFilename

    // 2. Delete DB record inside transaction
    await this.uow.transaction(async (ctx) => {
      const deleted = await this.attachmentRepository.txDelete(ctx, input.attachmentId)
      if (!deleted) {
        throw new AttachmentNotFoundError(this.config.entityName, input.attachmentId)
      }
    })

    // 3. Delete file from storage (best effort - log if fails)
    if (filePath) {
      try {
        await this.fileStorage.delete(filePath)
      } catch (err) {
        // Log but don't throw - orphaned files are acceptable
        console.error(`Failed to delete file ${filePath}:`, err)
      }
    }

    // 4. Publish domain event
    await this.eventBus.publish(
      createAttachmentDeletedEvent(this.config.entityName.toLowerCase(), {
        attachmentId: input.attachmentId,
        ownerId: input.ownerId,
        ownerType: this.config.entityName.toLowerCase(),
        filename,
      })
    )

    return { deleted: true }
  }
}
