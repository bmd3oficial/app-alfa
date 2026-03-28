import { z } from 'zod'

export const IncidentStatusSchema = z
  .enum(['Pendente', 'Em andamento', 'Concluida', 'Nao resolvida'])
  .brand<'IncidentStatus'>()

export type IncidentStatus = z.infer<typeof IncidentStatusSchema>

export const INCIDENT_STATUS = {
  PENDENTE: 'Pendente' as const,
  EM_ANDAMENTO: 'Em andamento' as const,
  CONCLUIDA: 'Concluida' as const,
  NAO_RESOLVIDA: 'Nao resolvida' as const,
} as const

export function createIncidentStatus(status: string): IncidentStatus {
  return IncidentStatusSchema.parse(status)
}

export function isIncidentOpen(status: IncidentStatus): boolean {
  return status === INCIDENT_STATUS.PENDENTE || status === INCIDENT_STATUS.EM_ANDAMENTO
}

export function isIncidentClosed(status: IncidentStatus): boolean {
  return status === INCIDENT_STATUS.CONCLUIDA || status === INCIDENT_STATUS.NAO_RESOLVIDA
}

export function canChangeStatus(from: IncidentStatus, to: IncidentStatus): boolean {
  // Allow transitions from any status to any other status for now
  // Can add specific business rules later
  return from !== to
}
