import api from './api';
import { unwrapResponse } from "./api-helpers";

export interface ClientExtraContact {
  id?: number;
  contact_type: string;
  value: string;
}

export interface ClientAttachment {
  id?: number;
  filename: string;
  file_path: string;
  file_size?: number;
  content_type?: string;
  uploaded_at?: string;
}

export interface Client {
  id: number;
  razao_social?: string;
  cnpj?: string;
  endereco?: string;
  numero?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  inscricao_estadual?: string;
  cep?: string;
  email?: string;
  telefone?: string;
  observacoes?: string;
  status: string;
  created_at: string;
  updated_at?: string;
  extra_contacts?: ClientExtraContact[];
  attachments?: ClientAttachment[];
}

export interface ClientCreate {
  razao_social?: string;
  cnpj?: string;
  endereco?: string;
  numero?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  inscricao_estadual?: string;
  cep?: string;
  email?: string;
  telefone?: string;
  observacoes?: string;
  status?: string;
  extra_contacts?: ClientExtraContact[];
}

export interface ClientUpdate {
  razao_social?: string;
  cnpj?: string;
  endereco?: string;
  numero?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  inscricao_estadual?: string;
  cep?: string;
  email?: string;
  telefone?: string;
  observacoes?: string;
  status?: string;
  extra_contacts?: ClientExtraContact[];
}

class ClientService {
  async getClients(params?: {
    skip?: number;
    limit?: number;
    offset?: number;
    status?: string;
    search?: string;
  }): Promise<{items: Client[], total: number} | Client[]> {
    const searchParams = new URLSearchParams();

    if (params?.skip) searchParams.append('skip', params.skip.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    if (params?.offset) searchParams.append('offset', params.offset.toString());
    if (params?.status) searchParams.append('status', params.status);
    if (params?.search) searchParams.append('search', params.search);

    const response = await api.get(`/api/v1/clients?${searchParams}`);
    const data = unwrapResponse<{items: Client[], total: number} | Client[]>(response.data);

    // Handle both paginated and non-paginated responses
    if (data && typeof data === 'object' && 'items' in data) {
      return data;
    }
    return data;
  }

  async getClientsCount(params?: {
    status?: string;
  }): Promise<{total: number}> {
    const result = await this.getClients({ ...params, limit: 1 });
    const data = Array.isArray(result) ? result : result;
    if (typeof data === 'object' && 'total' in data) return { total: (data as any).total };
    return { total: Array.isArray(data) ? data.length : 0 };
  }

  async getClient(id: number): Promise<Client> {
    const response = await api.get(`/api/v1/clients/${id}`);
    return unwrapResponse<Client>(response.data);
  }

  async createClient(client: ClientCreate): Promise<Client> {
    const response = await api.post('/api/v1/clients', client);
    return unwrapResponse<Client>(response.data);
  }

  async updateClient(id: number, client: ClientUpdate): Promise<Client> {
    const response = await api.patch(`/api/v1/clients/${id}`, client);
    return unwrapResponse<Client>(response.data);
  }

  async deleteClient(id: number): Promise<void> {
    await api.delete(`/api/v1/clients/${id}`);
  }

  async uploadAttachments(clientId: number, files: File[]): Promise<ClientAttachment[]> {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });

    const response = await api.post(`/api/v1/clients/${clientId}/attachments`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return unwrapResponse<ClientAttachment[]>(response.data);
  }

  async getAttachments(clientId: number): Promise<ClientAttachment[]> {
    const response = await api.get(`/api/v1/clients/${clientId}/attachments`);
    return unwrapResponse<ClientAttachment[]>(response.data);
  }

  async deleteAttachment(clientId: number, attachmentId: number): Promise<void> {
    await api.delete(`/api/v1/clients/${clientId}/attachments/${attachmentId}`);
  }

  async downloadAttachment(clientId: number, attachmentId: number, filename: string): Promise<void> {
    const response = await api.get(`/api/v1/clients/${clientId}/attachments/${attachmentId}/download`, {
      responseType: 'blob',
    });

    // Create blob URL and trigger download
    const blob = new Blob([response.data]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }
}

export const clientService = new ClientService();

export const BRAZILIAN_STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

// Funcao para formatar inscricao estadual
export const formatInscricaoEstadual = (value: string) => {
  const cleaned = value.replace(/\D/g, '')
  if (cleaned.length <= 12) {
    return cleaned
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1-$2')
  }
  return value
}
