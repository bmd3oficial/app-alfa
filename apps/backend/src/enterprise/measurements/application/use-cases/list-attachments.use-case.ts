import { MeasurementNotFoundError } from '../../domain/errors/measurement.errors'
import type { MeasurementAttachment } from '../../domain/measurement.entity'
import type { MeasurementRepository } from '../../domain/measurement.repository'
import type { MeasurementAttachmentRepository } from '../../domain/measurement-attachment.repository'

/**
 * Input for listing attachments.
 */
export interface ListAttachmentsInput {
  measurementId: number
}

/**
 * Result of listing attachments.
 */
export interface ListAttachmentsResult {
  attachments: MeasurementAttachment[]
}

/**
 * Use case for listing measurement attachments.
 */
export class ListAttachmentsUseCase {
  constructor(
    private readonly measurementRepository: MeasurementRepository,
    private readonly attachmentRepository: MeasurementAttachmentRepository
  ) {}

  async execute(input: ListAttachmentsInput): Promise<ListAttachmentsResult> {
    // Verify measurement exists
    const measurement = await this.measurementRepository.findById(input.measurementId)
    if (!measurement) {
      throw new MeasurementNotFoundError(input.measurementId)
    }

    const attachments = await this.attachmentRepository.findByMeasurementId(input.measurementId)

    return { attachments }
  }
}
