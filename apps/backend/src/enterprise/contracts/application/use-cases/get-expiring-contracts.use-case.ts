import type { ExpiringContract } from '../../domain/contract.entity'
import type { ContractRepository } from '../../domain/contract.repository'

export interface GetExpiringContractsInput {
  /** Number of days ahead to look for expiring contracts. Defaults to 30. */
  daysThreshold?: number
}

/**
 * Use case for getting contracts that are about to expire.
 * Returns active contracts with endDate within the specified threshold.
 */
export class GetExpiringContractsUseCase {
  constructor(private readonly contractRepository: ContractRepository) {}

  async execute(input: GetExpiringContractsInput = {}): Promise<ExpiringContract[]> {
    const daysThreshold = input.daysThreshold ?? 30
    return this.contractRepository.getExpiringContracts(daysThreshold)
  }
}
