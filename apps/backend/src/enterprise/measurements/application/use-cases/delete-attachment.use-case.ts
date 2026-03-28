import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { NotFoundError } from '@/shared/errors/domain-error'
import { MeasurementNotFoundError } from '../../domain/errors/measurement.errors'
import type { MeasurementRepository } from '../../domain/measurement.repository'
import type { MeasurementAttachmentRepository } from '../../domain/measurement-attachment.repository'

/**
 * Input for deleting an attachment.
 */
export interface DeleteAttachmentInput {
  measurementId: number
  attachmentId: number
}

/**
 * Use case for deleting a measurement attachment.
 *
 * Business rules:
 * - Measurement must exist
 * - Attachment must exist and belong to the measurement
 * - Physical file is deleted from disk
 * - Database record is deleted
 *
 * Uses a transaction to prevent TOCTOU race conditions.
 */
export class DeleteAttachmentUseCase {
  constructor(
    private readonly measurementRepository: MeasurementRepository,
    private readonly attachmentRepository: MeasurementAttachmentRepository,
    private readonly uow: UnitOfWork
  ) {}

  async execute(input: DeleteAttachmentInput): Promise<void> {
    // Use transaction to prevent TOCTOU race conditions
    // (attachment could be deleted between findById and delete)
    await this.uow.transaction(async (ctx) => {
      // 1. Verify measurement exists
      const measurement = await this.measurementRepository.txFindById(ctx, input.measurementId)
      if (!measurement) {
        throw new MeasurementNotFoundError(input.measurementId)
      }

      // 2. Get attachment and verify it belongs to the measurement
      const attachment = await this.attachmentRepository.txFindById(ctx, input.attachmentId)
      if (!attachment) {
        throw new NotFoundError(`Attachment with ID ${input.attachmentId} not found`, 'attachment')
      }

      if (attachment.measurementId !== input.measurementId) {
        throw new NotFoundError(
          `Attachment ${input.attachmentId} does not belong to measurement ${input.measurementId}`,
          'attachment'
        )
      }

      // 3. Delete database record first (within transaction)
      const deleted = await this.attachmentRepository.txDelete(ctx, input.attachmentId)
      if (!deleted) {
        throw new NotFoundError(`Attachment with ID ${input.attachmentId} not found`, 'attachment')
      }

      // 4. Delete physical file (outside transaction scope - best effort)
      // Done after DB delete succeeds to avoid orphaned DB records
      try {
        const fs = await import('fs/promises')
        await fs.unlink(attachment.filePath)
      } catch {
        // File may not exist, log but don't fail the operation
        console.warn(`Could not delete attachment file: ${attachment.filePath}`)
      }
    })
  }
}
