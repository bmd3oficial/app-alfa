import type { ContractSummary } from '../../domain/contract.entity'
import type { ContractRepository } from '../../domain/contract.repository'

/**
 * Use case for getting contract statistics/summary.
 */
export class GetContractsSummaryUseCase {
  constructor(private readonly contractRepository: ContractRepository) {}

  async execute(): Promise<ContractSummary> {
    return this.contractRepository.getSummary()
  }
}
