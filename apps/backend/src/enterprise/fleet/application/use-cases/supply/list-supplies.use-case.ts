import type { Supply } from '../../../domain/supply/supply.entity'
import type { SupplyRepository } from '../../../domain/supply/supply.repository'

export interface ListSuppliesInput {
  status?: 'Ativo' | 'Inativo'
  search?: string
  limit?: number
  offset?: number
}

export interface ListSuppliesResult {
  supplies: Supply[]
}

export class ListSuppliesUseCase {
  constructor(private readonly repository: SupplyRepository) {}

  async execute(input: ListSuppliesInput): Promise<ListSuppliesResult> {
    const supplies = await this.repository.findMany({
      status: input.status,
      search: input.search,
      limit: input.limit,
      offset: input.offset,
    })

    return { supplies }
  }
}
