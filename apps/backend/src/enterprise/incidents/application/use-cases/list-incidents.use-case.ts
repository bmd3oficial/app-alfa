import type { Incident } from '../../domain/incident.entity'
import type { IncidentRepository } from '../../domain/incident.repository'

export interface ListIncidentsInput {
  limit?: number
  offset?: number
  search?: string
}

export class ListIncidentsUseCase {
  constructor(private readonly incidentRepository: IncidentRepository) {}

  async execute(input: ListIncidentsInput): Promise<Incident[]> {
    return this.incidentRepository.findAll({
      limit: input.limit,
      offset: input.offset,
      search: input.search,
    })
  }
}
