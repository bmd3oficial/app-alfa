import { DomainError, NotFoundError } from '@/shared/errors/domain-error'

export class IncidentNotFoundError extends NotFoundError {
  constructor(incidentId: string | number) {
    super('Incident', String(incidentId))
  }
}

export class IncidentFinanceIntegrationError extends DomainError {
  constructor(incidentId: number, reason: string) {
    super(
      `Failed to create finance account for incident ${incidentId}: ${reason}`,
      'INCIDENT_FINANCE_INTEGRATION_ERROR'
    )
    this.name = 'IncidentFinanceIntegrationError'
  }
}
