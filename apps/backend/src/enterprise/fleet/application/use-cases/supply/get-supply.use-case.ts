import { SupplyNotFoundError } from '../../../domain/supply/errors/supply-not-found.error'
import type { Supply } from '../../../domain/supply/supply.entity'
import type { SupplyRepository } from '../../../domain/supply/supply.repository'

export interface GetSupplyInput {
  supplyId: number
}

export class GetSupplyUseCase {
  constructor(private readonly repository: SupplyRepository) {}

  async execute(input: GetSupplyInput): Promise<Supply> {
    const supply = await this.repository.findById(input.supplyId)
    if (!supply) {
      throw new SupplyNotFoundError(input.supplyId)
    }

    return supply
  }
}
