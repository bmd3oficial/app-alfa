import type { Incident, IncidentStatus } from '@/enterprise/incidents/domain/incident.entity'

let counter = 0

export function resetIncidentFactory() {
  counter = 0
}

export function createIncident(overrides?: Partial<Incident>): Incident {
  counter++
  const now = new Date()
  return {
    id: overrides?.id ?? counter,
    incidentType: overrides?.incidentType ?? 'Acidente',
    customIncidentType: overrides?.customIncidentType ?? null,
    driver: overrides?.driver ?? `Driver ${counter}`,
    location: overrides?.location ?? `Location ${counter}`,
    cidade: overrides?.cidade ?? null,
    cep: overrides?.cep ?? null,
    estado: overrides?.estado ?? null,
    date: overrides?.date ?? '2026-01-15',
    time: overrides?.time ?? '14:30',
    status: overrides?.status ?? ('Pendente' as IncidentStatus),
    description: overrides?.description ?? `Test incident ${counter}`,
    value: overrides?.value ?? null,
    userId: overrides?.userId ?? `user-${counter}`,
    createdAt: overrides?.createdAt ?? now,
    updatedAt: overrides?.updatedAt ?? now,
  }
}
