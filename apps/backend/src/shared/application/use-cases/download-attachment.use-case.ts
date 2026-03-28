import type {
  Attachment,
  AttachmentConfig,
  AttachmentRepository,
  CreateAttachmentInput,
  ListAttachmentsOptions,
} from '@/shared/domain/attachments'
import { AttachmentNotFoundError, AttachmentOwnerMismatchError } from '@/shared/domain/attachments'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'

/**
 * Input for download attachment use case.
 */
export interface DownloadAttachmentInput {
  ownerId: number
  attachmentId: number
}

/**
 * Result of download attachment use case.
 */
export interface DownloadAttachmentResult {
  data: Buffer
  filename: string
  mimeType: string
}

/**
 * Generic download attachment use case.
 *
 * Verifies ownership before allowing download.
 *
 * @typeParam TAttachment - The specific attachment entity type
 * @typeParam TCreateInput - The create input type (includes owner ID)
 * @typeParam TListOptions - The list options type (includes owner ID)
 */
export class DownloadAttachmentUseCase<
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
    private readonly config: AttachmentConfig,
    private readonly getOwnerIdFn: (attachment: TAttachment) => number
  ) {}

  async execute(input: DownloadAttachmentInput): Promise<DownloadAttachmentResult> {
    // 1. Find attachment
    const attachment = await this.attachmentRepository.findById(input.attachmentId)
    if (!attachment) {
      throw new AttachmentNotFoundError(this.config.entityName, input.attachmentId)
    }

    // 2. Verify ownership
    const attachmentOwnerId = this.getOwnerIdFn(attachment)
    if (attachmentOwnerId !== input.ownerId) {
      throw new AttachmentOwnerMismatchError(
        this.config.entityName,
        input.attachmentId,
        input.ownerId
      )
    }

    // 3. Check file path exists
    if (!attachment.filePath) {
      throw new AttachmentNotFoundError(this.config.entityName, input.attachmentId)
    }

    // 4. Read file from storage
    const buffer = await this.fileStorage.readFile(attachment.filePath)

    return {
      data: buffer,
      filename: attachment.originalFilename,
      mimeType: attachment.contentType ?? 'application/octet-stream',
    }
  }
}
