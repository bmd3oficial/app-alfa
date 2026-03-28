import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { ValidationError } from '@/shared/errors/domain-error'
import type { CreateSupplyData, Supply } from '../../../domain/supply/supply.entity'
import type { SupplyRepository } from '../../../domain/supply/supply.repository'

export class CreateSupplyUseCase {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly repository: SupplyRepository
  ) {}

  async execute(input: CreateSupplyData): Promise<Supply> {
    if (Number.isNaN(input.suppliedAt.getTime())) {
      throw new ValidationError('Invalid supply date/time', 'suppliedAt')
    }

    return this.uow.transaction(async (ctx) => {
      return this.repository.txCreate(ctx, input)
    })
  }
}
