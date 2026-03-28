import type { DashboardRepository, WasteType } from '../../domain/dashboard.repository'

interface ListWasteTypesInput {
  limit?: number
  offset?: number
}

export class ListWasteTypesUseCase {
  constructor(private readonly dashboardRepository: DashboardRepository) {}

  async execute(input: ListWasteTypesInput): Promise<{ data: WasteType[]; total: number }> {
    const limit = input.limit ?? 50
    const offset = input.offset ?? 0
    return this.dashboardRepository.listWasteTypes({ limit, offset })
  }
}
