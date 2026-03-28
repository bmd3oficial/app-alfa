import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { SupplyNotFoundError } from '../../../domain/supply/errors/supply-not-found.error'
import type { SupplyRepository } from '../../../domain/supply/supply.repository'

export interface DeleteSupplyInput {
  supplyId: number
}

export class DeleteSupplyUseCase {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly repository: SupplyRepository
  ) {}

  async execute(input: DeleteSupplyInput): Promise<void> {
    await this.uow.transaction(async (ctx) => {
      const existing = await this.repository.txFindById(ctx, input.supplyId)
      if (!existing) {
        throw new SupplyNotFoundError(input.supplyId)
      }

      await this.repository.txDelete(ctx, input.supplyId)
    })
  }
}
