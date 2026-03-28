import type { Database } from './connection'

/**
 * Type union that accepts both Database and Transaction context from Drizzle.
 * This allows repository methods to work with either the global db instance
 * or a transaction context passed from a use case.
 *
 * @example
 * ```typescript
 * async txFindById(dbOrTx: DatabaseOrTransaction, id: string) {
 *   return await dbOrTx.select().from(users).where(eq(users.id, id))
 * }
 * ```
 */
export type DatabaseOrTransaction = Database | Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * Helper function to execute operations within a database transaction.
 * Automatically handles commit on success and rollback on error.
 *
 * @param db - The database instance
 * @param callback - Async function containing operations to execute within the transaction
 * @returns The result of the callback function
 *
 * @example
 * ```typescript
 * const result = await withTransaction(db, async (tx) => {
 *   const user = await repository.txFindById(tx, userId)
 *   const updated = await repository.txUpdate(tx, userId, data)
 *   await eventBus.publish(event)
 *   return updated
 * })
 * ```
 *
 * @throws Will rollback the transaction and rethrow any error thrown within the callback
 */
export async function withTransaction<T>(
  db: Database,
  callback: (tx: DatabaseOrTransaction) => Promise<T>
): Promise<T> {
  return await db.transaction(callback)
}
