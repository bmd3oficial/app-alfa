import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { ValidationError } from '@/shared/errors/domain-error'
import { SupplyNotFoundError } from '../../../domain/supply/errors/supply-not-found.error'
import type { Supply, UpdateSupplyData } from '../../../domain/supply/supply.entity'
import type { SupplyRepository } from '../../../domain/supply/supply.repository'

export interface UpdateSupplyInput {
  supplyId: number
  data: UpdateSupplyData
}

export class UpdateSupplyUseCase {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly repository: SupplyRepository
  ) {}

  async execute(input: UpdateSupplyInput): Promise<Supply> {
    if (input.data.suppliedAt && Number.isNaN(input.data.suppliedAt.getTime())) {
      throw new ValidationError('Invalid supply date/time', 'suppliedAt')
    }

    return this.uow.transaction(async (ctx) => {
      const existing = await this.repository.txFindById(ctx, input.supplyId)
      if (!existing) {
        throw new SupplyNotFoundError(input.supplyId)
      }

      return this.repository.txUpdate(ctx, input.supplyId, input.data)
    })
  }
}
