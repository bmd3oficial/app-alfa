import type { EventBus } from '@/shared/domain/events/event-bus'
import type { Database } from '@/shared/infra/database/connection'
import { DrizzleUnitOfWork } from '@/shared/infra/database/drizzle-unit-of-work'
import { BulkDeleteIncidentsUseCase } from '../application/use-cases/bulk-delete-incidents.use-case'
import { CreateIncidentUseCase } from '../application/use-cases/create-incident.use-case'
import { DeleteIncidentUseCase } from '../application/use-cases/delete-incident.use-case'
import { GetIncidentUseCase } from '../application/use-cases/get-incident.use-case'
import { ListIncidentsUseCase } from '../application/use-cases/list-incidents.use-case'
import { UpdateIncidentUseCase } from '../application/use-cases/update-incident.use-case'
import { DrizzleIncidentRepository } from './repositories/drizzle-incident.repository'

export interface IncidentsDependencies {
  repositories: {
    incident: DrizzleIncidentRepository
  }
  useCases: {
    getIncident: GetIncidentUseCase
    listIncidents: ListIncidentsUseCase
    createIncident: CreateIncidentUseCase
    updateIncident: UpdateIncidentUseCase
    deleteIncident: DeleteIncidentUseCase
    bulkDeleteIncidents: BulkDeleteIncidentsUseCase
  }
}

export function createIncidentsDependencies(
  db: Database,
  eventBus: EventBus
): IncidentsDependencies {
  const incidentRepository = new DrizzleIncidentRepository(db)
  const uow = new DrizzleUnitOfWork(db)

  return {
    repositories: {
      incident: incidentRepository,
    },
    useCases: {
      getIncident: new GetIncidentUseCase(incidentRepository),
      listIncidents: new ListIncidentsUseCase(incidentRepository),
      createIncident: new CreateIncidentUseCase(incidentRepository, uow, eventBus),
      updateIncident: new UpdateIncidentUseCase(incidentRepository, uow, eventBus),
      deleteIncident: new DeleteIncidentUseCase(incidentRepository, uow, eventBus),
      bulkDeleteIncidents: new BulkDeleteIncidentsUseCase(incidentRepository, uow),
    },
  }
}
