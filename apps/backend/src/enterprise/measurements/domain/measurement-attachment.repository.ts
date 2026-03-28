import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { MeasurementAttachment } from './measurement.entity'

/**
 * Input for creating a new attachment.
 */
export interface CreateAttachmentInput {
  measurementId: number
  filename: string
  originalFilename: string
  filePath: string
  fileSize: number | null
  contentType: string | null
}

/**
 * Repository port for measurement attachments.
 */
export interface MeasurementAttachmentRepository {
  /**
   * Find an attachment by ID.
   */
  findById(id: number): Promise<MeasurementAttachment | null>

  /**
   * Find all attachments for a measurement.
   */
  findByMeasurementId(measurementId: number): Promise<MeasurementAttachment[]>

  /**
   * Create a new attachment.
   */
  create(input: CreateAttachmentInput): Promise<MeasurementAttachment>

  /**
   * Delete an attachment by ID.
   */
  delete(id: number): Promise<boolean>

  /**
   * Transactional find by ID.
   */
  txFindById(ctx: TransactionContext, id: number): Promise<MeasurementAttachment | null>

  /**
   * Transactional create.
   */
  txCreate(ctx: TransactionContext, input: CreateAttachmentInput): Promise<MeasurementAttachment>

  /**
   * Transactional delete.
   */
  txDelete(ctx: TransactionContext, id: number): Promise<boolean>
}
