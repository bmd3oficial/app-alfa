import type { TransactionContext, UnitOfWork } from '@/shared/domain/unit-of-work'
import type { Database } from './connection'
import type { DatabaseOrTransaction } from './with-transaction'

/**
 * WeakMap storing the relationship between opaque TransactionContext and actual Drizzle transaction.
 * Using WeakMap ensures automatic garbage collection when the context is no longer referenced.
 */
const transactionContextMap = new WeakMap<TransactionContext, DatabaseOrTransaction>()

/**
 * Creates an opaque TransactionContext from a Drizzle transaction.
 * The actual transaction is stored in a WeakMap and retrieved via unwrapTransactionContext.
 *
 * @param tx - The Drizzle transaction instance
 * @returns An opaque TransactionContext for use in domain/application layers
 */
function createTransactionContext(tx: DatabaseOrTransaction): TransactionContext {
  const ctx: TransactionContext = Object.freeze({ __brand: 'TransactionContext' as const })
  transactionContextMap.set(ctx, tx)
  return ctx
}

/**
 * Drizzle ORM implementation of UnitOfWork.
 *
 * Wraps Drizzle's transaction method and provides an opaque TransactionContext
 * that repositories can use without exposing Drizzle types to the domain layer.
 */
export class DrizzleUnitOfWork implements UnitOfWork {
  constructor(private readonly db: Database) {}

  async transaction<T>(work: (ctx: TransactionContext) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      const ctx = createTransactionContext(tx)
      return work(ctx)
    })
  }
}

/**
 * Type guard to check if a value looks like a Drizzle transaction object.
 * Drizzle transactions have select/insert/update/delete methods among others.
 */
function isDrizzleTransaction(value: unknown): value is DatabaseOrTransaction {
  return (
    typeof value === 'object' &&
    value !== null &&
    'select' in value &&
    'insert' in value &&
    'update' in value &&
    'delete' in value &&
    typeof (value as Record<string, unknown>).select === 'function'
  )
}

/**
 * Utility to unwrap TransactionContext back to DatabaseOrTransaction.
 * Used by repository implementations to access the actual Drizzle transaction.
 *
 * Supports two modes:
 * 1. Opaque TransactionContext created by DrizzleUnitOfWork (production use)
 * 2. Direct Drizzle transaction object (test/advanced use)
 *
 * @param ctx - The opaque TransactionContext from a use case, or a direct Drizzle transaction
 * @returns The underlying Drizzle transaction for database operations
 */
export function unwrapTransactionContext(
  ctx: TransactionContext | DatabaseOrTransaction
): DatabaseOrTransaction {
  // First, check if this is an opaque context from DrizzleUnitOfWork
  const mappedTx = transactionContextMap.get(ctx as TransactionContext)
  if (mappedTx) {
    return mappedTx
  }

  // Fallback: Check if ctx is already a Drizzle transaction (direct usage in tests)
  if (isDrizzleTransaction(ctx)) {
    return ctx
  }

  throw new Error(
    'Invalid transaction context: must be created by DrizzleUnitOfWork or be a valid Drizzle transaction'
  )
}
