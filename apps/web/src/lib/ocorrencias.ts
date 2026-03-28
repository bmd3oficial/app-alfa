import { createAxiosInstance } from './axios-config';

const api = createAxiosInstance();

export interface Incident {
  id: number;
  incident_type: string;
  custom_incident_type?: string;
  driver: string;
  location: string;
  cidade?: string;
  cep?: string;
  estado?: string;
  date: string;
  time: string;
  status: string;
  description?: string;
  value?: number;
  created_at: string;
}

export interface IncidentCreate {
  incident_type: string;
  custom_incident_type?: string | null;
  driver: string;
  location: string;
  cidade?: string;
  cep?: string;
  estado?: string;
  date: string;
  time: string;
  status?: string;
  description?: string;
  value?: number | null;
}

export interface IncidentUpdate {
  incident_type?: string;
  custom_incident_type?: string | null;
  driver?: string;
  location?: string;
  cidade?: string;
  cep?: string;
  estado?: string;
  date?: string;
  time?: string;
  status?: string;
  description?: string;
  value?: number | null;
}

export interface IncidentFilters {
  search?: string;
  skip?: number;
  limit?: number;
}

// Convert API response to frontend format
const convertIncidentFromAPI = (apiIncident: Record<string, unknown>): Incident => ({
  id: apiIncident.id as number,
  incident_type: apiIncident.incident_type as string,
  custom_incident_type: apiIncident.custom_incident_type as string | undefined,
  driver: apiIncident.driver as string,
  location: apiIncident.location as string,
  cidade: apiIncident.cidade as string | undefined,
  cep: apiIncident.cep as string | undefined,
  estado: apiIncident.estado as string | undefined,
  date: apiIncident.date as string,
  time: apiIncident.time as string,
  status: apiIncident.status as string,
  description: apiIncident.description as string | undefined,
  value: apiIncident.value as number | undefined,
  created_at: apiIncident.created_at as string,
});

export const incidentService = {
  async getIncidents(filters: IncidentFilters = {}): Promise<Incident[]> {
    const response = await api.get('/api/v1/ocorrencias/listar', { params: filters });
    return response.data.map(convertIncidentFromAPI);
  },

  async getIncident(id: number): Promise<Incident> {
    const response = await api.get(`/api/v1/ocorrencias/obter/${id}`);
    return convertIncidentFromAPI(response.data);
  },

  async createIncident(incident: IncidentCreate): Promise<Incident> {
    const response = await api.post('/api/v1/ocorrencias/criar', incident);
    return convertIncidentFromAPI(response.data);
  },

  async updateIncident(id: number, incident: IncidentUpdate): Promise<Incident> {
    const response = await api.put(`/api/v1/ocorrencias/editar/${id}`, incident);
    return convertIncidentFromAPI(response.data);
  },

  async deleteIncident(id: number): Promise<void> {
    await api.delete(`/api/v1/ocorrencias/deletar/${id}`);
  },

  async bulkDeleteIncidents(ids: number[]): Promise<void> {
    await api.post('/api/v1/ocorrencias/bulk-delete', ids);
  },
};
