import { mock } from 'bun:test'
import type { Database } from '@/shared/infra/database/connection'

/**
 * Creates a mock Database that simulates transaction behavior.
 * The transaction callback receives a mock transaction object.
 */
export function createMockDatabase(): Database & {
  _reset: () => void
  _getTransactionCount: () => number
} {
  let transactionCount = 0

  const mockDb = {
    transaction: mock(async <T>(callback: (tx: unknown) => Promise<T>): Promise<T> => {
      transactionCount++
      // Create a mock transaction context
      const mockTx = {
        select: mock(() => mockTx),
        insert: mock(() => mockTx),
        update: mock(() => mockTx),
        delete: mock(() => mockTx),
        from: mock(() => mockTx),
        where: mock(() => mockTx),
        set: mock(() => mockTx),
        values: mock(() => mockTx),
        returning: mock(() => []),
        limit: mock(() => mockTx),
      }
      return await callback(mockTx)
    }),
    // Add other database methods as needed
    select: mock(() => ({})),
    insert: mock(() => ({})),
    update: mock(() => ({})),
    delete: mock(() => ({})),
  } as unknown as Database

  return {
    ...mockDb,
    _reset: () => {
      transactionCount = 0
      ;(mockDb.transaction as ReturnType<typeof mock>).mockClear()
    },
    _getTransactionCount: () => transactionCount,
  }
}
