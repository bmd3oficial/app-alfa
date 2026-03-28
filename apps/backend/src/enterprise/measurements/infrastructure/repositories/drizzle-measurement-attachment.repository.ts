import { eq } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { measurementAttachments } from '@/shared/infra/database/schema/measurements'
import type { MeasurementAttachment } from '../../domain/measurement.entity'
import type {
  CreateAttachmentInput,
  MeasurementAttachmentRepository,
} from '../../domain/measurement-attachment.repository'

/**
 * Type alias for database or transaction executor.
 */
type DbExecutor = Database | ReturnType<typeof unwrapTransactionContext>

/**
 * Drizzle ORM implementation of MeasurementAttachmentRepository.
 */
export class DrizzleMeasurementAttachmentRepository implements MeasurementAttachmentRepository {
  constructor(private readonly db: Database) {}

  async findById(id: number): Promise<MeasurementAttachment | null> {
    return this.doFindById(this.db, id)
  }

  async findByMeasurementId(measurementId: number): Promise<MeasurementAttachment[]> {
    return this.db
      .select()
      .from(measurementAttachments)
      .where(eq(measurementAttachments.measurementId, measurementId))
  }

  async create(input: CreateAttachmentInput): Promise<MeasurementAttachment> {
    return this.doCreate(this.db, input)
  }

  async delete(id: number): Promise<boolean> {
    return this.doDelete(this.db, id)
  }

  async txFindById(ctx: TransactionContext, id: number): Promise<MeasurementAttachment | null> {
    const tx = unwrapTransactionContext(ctx)
    return this.doFindById(tx, id)
  }

  async txCreate(
    ctx: TransactionContext,
    input: CreateAttachmentInput
  ): Promise<MeasurementAttachment> {
    const tx = unwrapTransactionContext(ctx)
    return this.doCreate(tx, input)
  }

  async txDelete(ctx: TransactionContext, id: number): Promise<boolean> {
    const tx = unwrapTransactionContext(ctx)
    return this.doDelete(tx, id)
  }

  private async doFindById(
    executor: DbExecutor,
    id: number
  ): Promise<MeasurementAttachment | null> {
    const result = await executor
      .select()
      .from(measurementAttachments)
      .where(eq(measurementAttachments.id, id))
      .limit(1)

    return result[0] ?? null
  }

  private async doCreate(
    executor: DbExecutor,
    input: CreateAttachmentInput
  ): Promise<MeasurementAttachment> {
    const result = await executor
      .insert(measurementAttachments)
      .values({
        measurementId: input.measurementId,
        filename: input.filename,
        originalFilename: input.originalFilename,
        filePath: input.filePath,
        fileSize: input.fileSize,
        contentType: input.contentType,
      })
      .returning()

    return result[0]!
  }

  private async doDelete(executor: DbExecutor, id: number): Promise<boolean> {
    const result = await executor
      .delete(measurementAttachments)
      .where(eq(measurementAttachments.id, id))
      .returning({ id: measurementAttachments.id })

    return result.length > 0
  }
}
