import type { Database } from '@/shared/infra/database/connection'
import { ListClientLocationsUseCase } from '../application/use-cases/list-client-locations.use-case'
import { ListWasteTypesUseCase } from '../application/use-cases/list-waste-types.use-case'
import { DrizzleDashboardRepository } from './repositories/drizzle-dashboard.repository'

export interface DashboardDependencies {
  repository: DrizzleDashboardRepository
  useCases: {
    listClientLocations: ListClientLocationsUseCase
    listWasteTypes: ListWasteTypesUseCase
  }
}

export function createDashboardDependencies(db: Database): DashboardDependencies {
  const repository = new DrizzleDashboardRepository(db)

  return {
    repository,
    useCases: {
      listClientLocations: new ListClientLocationsUseCase(repository),
      listWasteTypes: new ListWasteTypesUseCase(repository),
    },
  }
}
