import { count, desc, eq } from 'drizzle-orm'
import type { PgColumn, PgTableWithColumns } from 'drizzle-orm/pg-core'
import type {
  Attachment,
  CreateAttachmentInput,
  ListAttachmentsOptions,
  ListAttachmentsResult,
} from '@/shared/domain/attachments'
import type { AttachmentRepository } from '@/shared/domain/attachments/attachment.repository'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { Database } from './connection'
import { unwrapTransactionContext } from './drizzle-unit-of-work'
import type { DatabaseOrTransaction } from './with-transaction'

/**
 * Configuration for a specific attachment table.
 * Maps the generic operations to the correct Drizzle table and columns.
 */
export interface AttachmentTableConfig<
  TCreateInput extends CreateAttachmentInput,
  TListOptions extends ListAttachmentsOptions,
> {
  /** The Drizzle table reference (e.g., clientAttachments) */
  table: PgTableWithColumns<any>
  /** The owner ID column (e.g., clientAttachments.clientId) */
  ownerIdColumn: PgColumn
  /** The uploadedAt column for ordering */
  uploadedAtColumn: PgColumn
  /** The id column */
  idColumn: PgColumn
  /** Extract the owner ID value from list options */
  getOwnerId: (options: TListOptions) => number
  /** Convert create input to insert values for this table */
  toInsertValues: (input: TCreateInput) => Record<string, unknown>
}

/**
 * Generic Drizzle attachment repository implementation.
 * Replaces 6 identical per-BC implementations with a single configurable class.
 *
 * Each BC creates an instance with its specific table config.
 */
export class DrizzleAttachmentRepository<
  TAttachment extends Attachment,
  TCreateInput extends CreateAttachmentInput,
  TListOptions extends ListAttachmentsOptions,
> implements AttachmentRepository<TAttachment, TCreateInput, TListOptions>
{
  constructor(
    private readonly db: Database,
    private readonly config: AttachmentTableConfig<TCreateInput, TListOptions>
  ) {}

  async findById(id: number): Promise<TAttachment | null> {
    return this.doFindById(this.db, id)
  }

  async findByOwner(options: TListOptions): Promise<ListAttachmentsResult<TAttachment>> {
    return this.doFindByOwner(this.db, options)
  }

  async countByOwner(ownerId: number): Promise<number> {
    return this.doCountByOwner(this.db, ownerId)
  }

  async create(input: TCreateInput): Promise<TAttachment> {
    return this.doCreate(this.db, input)
  }

  async delete(id: number): Promise<boolean> {
    return this.doDelete(this.db, id)
  }

  async txFindById(ctx: TransactionContext, id: number): Promise<TAttachment | null> {
    return this.doFindById(unwrapTransactionContext(ctx), id)
  }

  async txCreate(ctx: TransactionContext, input: TCreateInput): Promise<TAttachment> {
    return this.doCreate(unwrapTransactionContext(ctx), input)
  }

  async txDelete(ctx: TransactionContext, id: number): Promise<boolean> {
    return this.doDelete(unwrapTransactionContext(ctx), id)
  }

  private async doFindById(dbOrTx: DatabaseOrTransaction, id: number): Promise<TAttachment | null> {
    const { table, idColumn } = this.config
    const result = await (dbOrTx as any).select().from(table).where(eq(idColumn, id)).limit(1)

    return (result[0] as TAttachment | undefined) ?? null
  }

  private async doFindByOwner(
    dbOrTx: DatabaseOrTransaction,
    options: TListOptions
  ): Promise<ListAttachmentsResult<TAttachment>> {
    const { table, ownerIdColumn, uploadedAtColumn } = this.config
    const ownerId = this.config.getOwnerId(options)
    const { limit = 50, offset = 0 } = options

    const [attachments, totalResult] = await Promise.all([
      (dbOrTx as any)
        .select()
        .from(table)
        .where(eq(ownerIdColumn, ownerId))
        .orderBy(desc(uploadedAtColumn))
        .limit(limit)
        .offset(offset),
      (dbOrTx as any).select({ count: count() }).from(table).where(eq(ownerIdColumn, ownerId)),
    ])

    return {
      attachments: attachments as TAttachment[],
      total: totalResult[0]?.count ?? 0,
    }
  }

  private async doCountByOwner(dbOrTx: DatabaseOrTransaction, ownerId: number): Promise<number> {
    const { table, ownerIdColumn } = this.config
    const result = await (dbOrTx as any)
      .select({ count: count() })
      .from(table)
      .where(eq(ownerIdColumn, ownerId))

    return result[0]?.count ?? 0
  }

  private async doCreate(dbOrTx: DatabaseOrTransaction, input: TCreateInput): Promise<TAttachment> {
    const { table } = this.config
    const result = await (dbOrTx as any)
      .insert(table)
      .values(this.config.toInsertValues(input))
      .returning()

    return result[0]! as TAttachment
  }

  private async doDelete(dbOrTx: DatabaseOrTransaction, id: number): Promise<boolean> {
    const { table, idColumn } = this.config
    const result = await (dbOrTx as any)
      .delete(table)
      .where(eq(idColumn, id))
      .returning({ id: idColumn })

    return result.length > 0
  }
}
