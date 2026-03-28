import type { ClientLocation, DashboardRepository } from '../../domain/dashboard.repository'

export class ListClientLocationsUseCase {
  constructor(private readonly dashboardRepository: DashboardRepository) {}

  async execute(): Promise<{ data: ClientLocation[]; total: number }> {
    const data = await this.dashboardRepository.listClientLocations()
    return { data, total: data.length }
  }
}
