import path from 'path'
import { NotFoundError } from '@/shared/errors/domain-error'
import { MeasurementNotFoundError } from '../../domain/errors/measurement.errors'
import type { MeasurementAttachment } from '../../domain/measurement.entity'
import type { MeasurementRepository } from '../../domain/measurement.repository'
import type { MeasurementAttachmentRepository } from '../../domain/measurement-attachment.repository'

/**
 * Input for getting an attachment.
 */
export interface GetAttachmentInput {
  measurementId: number
  attachmentId: number
}

/**
 * Result of getting an attachment.
 */
export interface GetAttachmentResult {
  attachment: MeasurementAttachment
  fileBuffer: Buffer
}

/**
 * Use case for getting/downloading a measurement attachment.
 *
 * Business rules:
 * - Measurement must exist
 * - Attachment must exist and belong to the measurement
 * - File must exist on disk
 */
export class GetAttachmentUseCase {
  constructor(
    private readonly measurementRepository: MeasurementRepository,
    private readonly attachmentRepository: MeasurementAttachmentRepository,
    private readonly uploadDir: string
  ) {}

  async execute(input: GetAttachmentInput): Promise<GetAttachmentResult> {
    // 1. Verify measurement exists
    const measurement = await this.measurementRepository.findById(input.measurementId)
    if (!measurement) {
      throw new MeasurementNotFoundError(input.measurementId)
    }

    // 2. Get attachment and verify it belongs to the measurement
    const attachment = await this.attachmentRepository.findById(input.attachmentId)
    if (!attachment) {
      throw new NotFoundError(`Attachment with ID ${input.attachmentId} not found`, 'attachment')
    }

    if (attachment.measurementId !== input.measurementId) {
      throw new NotFoundError(
        `Attachment ${input.attachmentId} does not belong to measurement ${input.measurementId}`,
        'attachment'
      )
    }

    // 3. Validate file path is within upload directory (prevent path traversal)
    const resolvedPath = path.resolve(attachment.filePath)
    const resolvedUploadDir = path.resolve(this.uploadDir)

    if (!resolvedPath.startsWith(resolvedUploadDir + path.sep)) {
      throw new NotFoundError('Attachment file path is invalid', 'attachment')
    }

    // 4. Read file from disk
    const fs = await import('fs/promises')

    try {
      const fileBuffer = await fs.readFile(resolvedPath)
      return { attachment, fileBuffer }
    } catch {
      throw new NotFoundError(`Attachment file not found on disk`, 'attachment')
    }
  }
}
