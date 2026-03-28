import { mock } from 'bun:test'
import type { TransactionContext, UnitOfWork } from '@/shared/domain/unit-of-work'

/**
 * Creates a mock UnitOfWork that simulates transaction behavior.
 * The transaction callback receives a mock transaction context.
 */
export function createMockUnitOfWork(): UnitOfWork & {
  _reset: () => void
  _getTransactionCount: () => number
} {
  let transactionCount = 0

  const mockUow = {
    transaction: mock(async <T>(callback: (ctx: TransactionContext) => Promise<T>): Promise<T> => {
      transactionCount++
      // Create a mock transaction context (opaque branded type)
      const mockCtx = { __brand: 'TransactionContext' } as TransactionContext
      return await callback(mockCtx)
    }),
  } as UnitOfWork

  return {
    ...mockUow,
    _reset: () => {
      transactionCount = 0
      ;(mockUow.transaction as ReturnType<typeof mock>).mockClear()
    },
    _getTransactionCount: () => transactionCount,
  }
}
