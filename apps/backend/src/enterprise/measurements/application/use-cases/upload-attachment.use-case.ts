import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import { ValidationError } from '@/shared/errors/domain-error'
import { MeasurementNotFoundError } from '../../domain/errors/measurement.errors'
import type { MeasurementAttachment } from '../../domain/measurement.entity'
import type { MeasurementRepository } from '../../domain/measurement.repository'
import type { MeasurementAttachmentRepository } from '../../domain/measurement-attachment.repository'

/**
 * Allowed file types for attachments.
 */
const ALLOWED_CONTENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]

/**
 * Maximum file size (10MB).
 */
const MAX_FILE_SIZE = 10 * 1024 * 1024

/**
 * Input for uploading an attachment.
 */
export interface UploadAttachmentInput {
  measurementId: number
  file: {
    name: string
    type: string
    size: number
    arrayBuffer: () => Promise<ArrayBuffer>
  }
}

/**
 * Result of uploading an attachment.
 */
export interface UploadAttachmentResult {
  attachment: MeasurementAttachment
}

/**
 * Use case for uploading a measurement attachment.
 *
 * Business rules:
 * - Measurement must exist
 * - File type must be allowed (images, PDF, Word, Excel)
 * - File size must not exceed 10MB
 * - Delegates file storage to FileStoragePort
 */
export class UploadAttachmentUseCase {
  constructor(
    private readonly measurementRepository: MeasurementRepository,
    private readonly attachmentRepository: MeasurementAttachmentRepository,
    private readonly fileStorage: FileStoragePort
  ) {}

  async execute(input: UploadAttachmentInput): Promise<UploadAttachmentResult> {
    // 1. Verify measurement exists
    const measurement = await this.measurementRepository.findById(input.measurementId)
    if (!measurement) {
      throw new MeasurementNotFoundError(input.measurementId)
    }

    // 2. Validate file type
    if (!ALLOWED_CONTENT_TYPES.includes(input.file.type)) {
      throw new ValidationError(
        `File type '${input.file.type}' is not allowed. Allowed types: images, PDF, Word, Excel`,
        'file'
      )
    }

    // 3. Validate file size
    if (input.file.size > MAX_FILE_SIZE) {
      throw new ValidationError(`File size exceeds maximum allowed (10MB)`, 'file')
    }

    // 4. Upload file via FileStoragePort
    const blob = new Blob([await input.file.arrayBuffer()], { type: input.file.type })
    // Preserve original filename for the storage service
    const file = new File([blob], input.file.name, { type: input.file.type })
    const uploadResult = await this.fileStorage.upload(file, `measurements/${input.measurementId}`)

    // 5. Create attachment record with compensating transaction
    // If DB insert fails, cleanup the orphaned file
    try {
      const attachment = await this.attachmentRepository.create({
        measurementId: input.measurementId,
        filename: uploadResult.filename,
        originalFilename: uploadResult.originalFilename,
        filePath: uploadResult.filePath,
        fileSize: uploadResult.fileSize,
        contentType: uploadResult.contentType,
      })

      return { attachment }
    } catch (error) {
      // Compensating action: cleanup orphaned file on DB failure
      try {
        await this.fileStorage.delete(uploadResult.filePath)
      } catch {
        // Log but don't throw - best effort cleanup
        console.error(`Failed to cleanup orphaned file: ${uploadResult.filePath}`)
      }
      throw error
    }
  }
}
