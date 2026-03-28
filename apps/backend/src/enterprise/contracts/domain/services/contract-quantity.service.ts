import type { TransactionContext } from '@/shared/domain/unit-of-work'

/**
 * Contract Quantity Service interface (Port).
 *
 * This service calculates and updates the consumed quantity and progress
 * percentage of contracts based on their associated measurements.
 *
 * It replaces the PostgreSQL trigger that was previously used for this purpose,
 * following the DDD principle of moving business logic into the domain layer.
 */
export interface ContractQuantityService {
  /**
   * Recalculates consumed quantity and progress percentage for a specific contract.
   * Should be called when measurements are created, updated, or deleted.
   *
   * @param contractId - The contract to recalculate
   */
  recalculate(contractId: number): Promise<void>

  /**
   * Recalculates consumed quantity and progress percentage for a specific contract
   * within a transaction context.
   *
   * @param ctx - Transaction context from UnitOfWork
   * @param contractId - The contract to recalculate
   */
  txRecalculate(ctx: TransactionContext, contractId: number): Promise<void>
}

/**
 * Result of a contract quantity calculation.
 */
export interface ContractQuantityResult {
  consumedQuantity: string
  progressPercentage: number
}

/**
 * Calculates progress percentage based on consumed and total quantities.
 *
 * @param consumed - The consumed quantity (string for decimal precision)
 * @param total - The total quantity (string for decimal precision)
 * @returns Progress percentage as an integer (0-100)
 */
export function calculateProgressPercentage(consumed: string | null, total: string | null): number {
  const consumedNum = parseFloat(consumed ?? '0')
  const totalNum = parseFloat(total ?? '0')

  if (totalNum <= 0) {
    return 0
  }

  const percentage = (consumedNum / totalNum) * 100
  return Math.min(Math.round(percentage), 100)
}
