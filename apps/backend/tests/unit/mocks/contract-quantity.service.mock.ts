import { mock } from 'bun:test'
import type { ContractQuantityService } from '@/enterprise/contracts/domain/services/contract-quantity.service'
import type { TransactionContext } from '@/shared/domain/unit-of-work'

/**
 * Creates a mock ContractQuantityService for unit testing.
 */
export function createMockContractQuantityService(): ContractQuantityService & {
  _reset: () => void
  _getRecalculateCalls: () => number[]
  _getTxRecalculateCalls: () => number[]
} {
  const recalculateCalls: number[] = []
  const txRecalculateCalls: number[] = []

  const mockService: ContractQuantityService = {
    recalculate: mock(async (contractId: number) => {
      recalculateCalls.push(contractId)
    }),
    txRecalculate: mock(async (_ctx: TransactionContext, contractId: number) => {
      txRecalculateCalls.push(contractId)
    }),
  }

  return {
    ...mockService,
    _reset: () => {
      recalculateCalls.length = 0
      txRecalculateCalls.length = 0
      ;(mockService.recalculate as ReturnType<typeof mock>).mockClear()
      ;(mockService.txRecalculate as ReturnType<typeof mock>).mockClear()
    },
    _getRecalculateCalls: () => [...recalculateCalls],
    _getTxRecalculateCalls: () => [...txRecalculateCalls],
  }
}
