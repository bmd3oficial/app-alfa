import { eq, sql } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { contracts } from '@/shared/infra/database/schema/contracts'
import { measurements } from '@/shared/infra/database/schema/measurements'
import type { DatabaseOrTransaction } from '@/shared/infra/database/with-transaction'
import { ContractNotFoundError } from '../../domain/errors/contract.errors'
import type { ContractQuantityService } from '../../domain/services/contract-quantity.service'
import { calculateProgressPercentage } from '../../domain/services/contract-quantity.service'

/**
 * Drizzle ORM implementation of ContractQuantityService.
 *
 * Calculates consumed quantity by summing the net_weight of all measurements
 * associated with a contract, then calculates progress as a percentage of
 * total_quantity.
 */
export class DrizzleContractQuantityService implements ContractQuantityService {
  constructor(private readonly db: Database) {}

  async recalculate(contractId: number): Promise<void> {
    await this.doRecalculate(this.db, contractId)
  }

  async txRecalculate(ctx: TransactionContext, contractId: number): Promise<void> {
    const dbOrTx = unwrapTransactionContext(ctx)
    await this.doRecalculate(dbOrTx, contractId)
  }

  /**
   * Internal implementation that works with both db and transaction.
   */
  private async doRecalculate(dbOrTx: DatabaseOrTransaction, contractId: number): Promise<void> {
    // Get the sum of net_weight from all measurements for this contract
    const measurementSum = await dbOrTx
      .select({
        totalConsumed: sql<string>`COALESCE(SUM(${measurements.netWeight}), 0)::numeric`,
      })
      .from(measurements)
      .where(eq(measurements.contractId, contractId))

    const consumedQuantity = measurementSum[0]?.totalConsumed ?? '0'

    // Get the contract's total quantity
    const contractData = await dbOrTx
      .select({
        totalQuantity: contracts.totalQuantity,
      })
      .from(contracts)
      .where(eq(contracts.id, contractId))
      .limit(1)

    if (!contractData[0]) {
      // Contract not found - throw error to signal data inconsistency
      // If this happens, it indicates either:
      // 1. A bug in the calling code (recalculating for non-existent contract)
      // 2. A race condition that should be handled at the use case level
      throw new ContractNotFoundError(contractId)
    }

    const totalQuantity = contractData[0].totalQuantity
    const progressPercentage = calculateProgressPercentage(consumedQuantity, totalQuantity)

    // Update the contract with new consumed quantity and progress
    await dbOrTx
      .update(contracts)
      .set({
        consumedQuantity,
        progressPercentage,
      })
      .where(eq(contracts.id, contractId))
  }
}
