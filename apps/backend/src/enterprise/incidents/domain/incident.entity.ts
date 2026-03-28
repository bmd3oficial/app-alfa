export type IncidentStatus = 'Pendente' | 'Em andamento' | 'Concluida' | 'Nao resolvida'

export interface Incident {
  id: number
  incidentType: string
  customIncidentType: string | null
  driver: string
  location: string
  cidade: string | null
  cep: string | null
  estado: string | null
  date: string
  time: string
  status: IncidentStatus
  description: string | null
  value: string | null
  userId: string
  createdAt: Date
  updatedAt: Date
}

export interface CreateIncidentInput {
  incidentType: string
  customIncidentType?: string | null
  driver: string
  location: string
  cidade?: string | null
  cep?: string | null
  estado?: string | null
  date: string
  time: string
  status?: IncidentStatus
  description?: string | null
  value?: string | null
  userId: string
}

export interface UpdateIncidentInput {
  incidentType?: string
  customIncidentType?: string | null
  driver?: string
  location?: string
  cidade?: string | null
  cep?: string | null
  estado?: string | null
  date?: string
  time?: string
  status?: IncidentStatus
  description?: string | null
  value?: string | null
}
