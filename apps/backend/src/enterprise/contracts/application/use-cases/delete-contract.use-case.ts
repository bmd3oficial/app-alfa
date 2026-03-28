import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type { ContractRepository } from '../../domain/contract.repository'
import { ContractNotFoundError } from '../../domain/errors/contract.errors'
import { createContractDeletedEvent } from '../../domain/events/contract.events'
import { createContractId } from '../../domain/value-objects/contract-id'

export interface DeleteContractInput {
  contractId: number
  userId: string
}

export interface DeleteContractOutput {
  deleted: boolean
  contractId: number
}

/**
 * Use case for deleting a contract.
 *
 * Note: This performs a hard delete. Measurements associated with the contract
 * are NOT deleted (they have onDelete: 'set null' in the schema).
 */
export class DeleteContractUseCase {
  constructor(
    private readonly contractRepository: ContractRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: DeleteContractInput): Promise<DeleteContractOutput> {
    const contractId = createContractId(input.contractId)

    return this.uow.transaction(async (ctx) => {
      // Check if contract exists
      const existingContract = await this.contractRepository.txFindById(ctx, contractId)
      if (!existingContract) {
        throw new ContractNotFoundError(input.contractId)
      }

      // Delete the contract
      const deleted = await this.contractRepository.txDelete(ctx, contractId)

      // Publish domain event
      await this.eventBus.publish(
        createContractDeletedEvent({
          contractId: input.contractId,
          contractNumber: existingContract.contractNumber,
          userId: input.userId,
        })
      )

      return {
        deleted,
        contractId: input.contractId,
      }
    })
  }
}
