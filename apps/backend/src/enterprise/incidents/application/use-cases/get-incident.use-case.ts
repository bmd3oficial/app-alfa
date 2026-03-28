import { IncidentNotFoundError } from '../../domain/errors/incident.errors'
import type { Incident } from '../../domain/incident.entity'
import type { IncidentRepository } from '../../domain/incident.repository'

export interface GetIncidentInput {
  incidentId: number
}

export class GetIncidentUseCase {
  constructor(private readonly incidentRepository: IncidentRepository) {}

  async execute(input: GetIncidentInput): Promise<Incident> {
    const incident = await this.incidentRepository.findById(input.incidentId)
    if (!incident) {
      throw new IncidentNotFoundError(input.incidentId)
    }
    return incident
  }
}
