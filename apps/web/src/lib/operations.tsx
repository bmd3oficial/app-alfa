interface UserData {
  email: string;
  password: string;
  full_name?: string;
  is_active?: boolean;
  role?: string;
}

interface PasswordData {
  current_password: string;
  new_password: string;
}

interface PermissionGroupData {
  name: string;
  description: string;
  permissions?: string[];
}

import { createAxiosInstance } from './axios-config';
import { unwrapResponse } from './api-helpers';

const api = createAxiosInstance();

// Client interfaces moved to @/lib/clients

export interface FornecedorExtraContact {
  id: number;
  contact_type: 'phone' | 'email' | 'whatsapp';
  value: string;
}

export interface FornecedorAttachment {
  id: number;
  filename: string;
  original_filename: string;
  file_path: string;
  file_size?: number;
  content_type?: string;
  uploaded_at?: string;
}

export interface Fornecedor {
  id: number;
  tipo_pessoa: 'Jurídica' | 'Física';
  razao_social: string;
  nome_fantasia?: string;
  documento: string;
  inscricao_estadual?: string;
  inscricao_municipal?: string;
  endereco: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
  email: string;
  telefone: string;
  celular?: string;
  contato_responsavel?: string;
  banco?: string;
  agencia?: string;
  conta?: string;
  tipo_conta?: 'Corrente' | 'Poupança';
  pix?: string;
  categoria?: string;
  observacoes?: string;
  status: 'Ativo' | 'Inativo';
  created_at: string;
  updated_at?: string;
  extra_contacts: FornecedorExtraContact[];
  attachments: FornecedorAttachment[];
}

export interface FornecedorExtraContactCreate {
  contact_type: 'phone' | 'email' | 'whatsapp';
  value: string;
}

export interface FornecedorCreate {
  tipo_pessoa?: 'Jurídica' | 'Física' | null;
  razao_social?: string | null;
  nome_fantasia?: string | null;
  documento?: string | null;
  inscricao_estadual?: string | null;
  inscricao_municipal?: string | null;
  endereco?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  estado?: string | null;
  cep?: string | null;
  email?: string | null;
  telefone?: string | null;
  celular?: string | null;
  contato_responsavel?: string | null;
  banco?: string | null;
  agencia?: string | null;
  conta?: string | null;
  tipo_conta?: 'Corrente' | 'Poupança' | null;
  pix?: string | null;
  categoria?: string | null;
  observacoes?: string | null;
  status?: 'Ativo' | 'Inativo';
  extra_contacts?: FornecedorExtraContactCreate[];
}

// clientService moved to @/lib/clients

export const fornecedorService = {
  getFornecedores: async (params?: { skip?: number; limit?: number; status?: string; search?: string; }) => {
    const response = await api.get<Fornecedor[]>('/api/v1/suppliers', { params });
    return unwrapResponse<Fornecedor[]>(response.data);
  },
  getFornecedor: async (id: number) => {
    const response = await api.get<Fornecedor>(`/api/v1/suppliers/${id}`);
    return unwrapResponse<Fornecedor>(response.data);
  },
  createFornecedor: async (fornecedorData: FornecedorCreate) => {
    const response = await api.post<Fornecedor>('/api/v1/suppliers', fornecedorData);
    return unwrapResponse<Fornecedor>(response.data);
  },
  updateFornecedor: async (id: number, fornecedorData: Partial<FornecedorCreate>) => {
    const response = await api.patch<Fornecedor>(`/api/v1/suppliers/${id}`, fornecedorData);
    return unwrapResponse<Fornecedor>(response.data);
  },
  deleteFornecedor: async (id: number) => {
    await api.delete(`/api/v1/suppliers/${id}`);
  },

  // Attachment methods
  getAttachments: async (fornecedorId: number) => {
    const response = await api.get(`/api/v1/suppliers/${fornecedorId}/attachments`);
    return unwrapResponse(response.data);
  },

  uploadAttachments: async (fornecedorId: number, files: File[]) => {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });

    const response = await api.post(
      `/api/v1/suppliers/${fornecedorId}/attachments`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return unwrapResponse(response.data);
  },

  downloadAttachment: async (fornecedorId: number, attachmentId: number, filename: string) => {
    const response = await api.get(
      `/api/v1/suppliers/${fornecedorId}/attachments/${attachmentId}/download`,
      { responseType: 'blob' }
    );

    // Create blob link to download
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  deleteAttachment: async (fornecedorId: number, attachmentId: number) => {
    await api.delete(`/api/v1/suppliers/${fornecedorId}/attachments/${attachmentId}`);
  },
};

export const authService = {
  login: async (email: string, password: string) => {
    const response = await api.post('/api/v1/auth/login', { email, password });
    return response.data;
  },
  register: async (userData: UserData) => {
    const response = await api.post('/api/v1/auth/register', userData);
    return unwrapResponse(response.data);
  },
};

export const userService = {
  getUsers: async () => {
    const response = await api.get('/api/v1/users');
    return unwrapResponse(response.data);
  },
  getUser: async (id: number) => {
    const response = await api.get(`/api/v1/users/${id}`);
    return unwrapResponse(response.data);
  },
  createUser: async (userData: UserData) => {
    const response = await api.post('/api/v1/users', userData);
    return unwrapResponse(response.data);
  },
  updateUser: async (id: number, userData: UserData) => {
    const response = await api.patch(`/api/v1/users/${id}`, userData);
    return unwrapResponse(response.data);
  },
  deleteUser: async (id: number) => {
    await api.delete(`/api/v1/users/${id}`);
  },
  changePassword: async (id: number, passwordData: PasswordData) => {
    const response = await api.post('/api/v1/auth/change-password', passwordData);
    return unwrapResponse(response.data);
  },
};

export const permissionService = {
  getPermissionGroups: async () => {
    const response = await api.get('/api/v1/permission-groups');
    return unwrapResponse(response.data);
  },
  createPermissionGroup: async (groupData: PermissionGroupData) => {
    const response = await api.post('/api/v1/permission-groups', groupData);
    return unwrapResponse(response.data);
  },
  updatePermissionGroup: async (id: number, groupData: PermissionGroupData) => {
    const response = await api.patch(`/api/v1/permission-groups/${id}`, groupData);
    return unwrapResponse(response.data);
  },
  deletePermissionGroup: async (id: number) => {
    await api.delete(`/api/v1/permission-groups/${id}`);
  },
  getPermissions: async () => {
    const response = await api.get('/api/v1/permissions');
    return unwrapResponse(response.data);
  },
  getPermissionsByModule: async (module: string) => {
    const response = await api.get(`/api/v1/permissions?module=${module}`);
    return unwrapResponse(response.data);
  },
};

// Função para validar CPF
export const validateCPF = (cpf: string): boolean => {
  const cleaned = cpf.replace(/\D/g, '');
  
  if (cleaned.length !== 11) return false;
  
  // Verifica se todos os dígitos são iguais
  if (/^(\d)\1{10}$/.test(cleaned)) return false;
  
  // Validação do primeiro dígito verificador
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cleaned.charAt(i)) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(cleaned.charAt(9))) return false;
  
  // Validação do segundo dígito verificador
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cleaned.charAt(i)) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(cleaned.charAt(10))) return false;
  
  return true;
};

// Função para validar CNPJ
export const validateCNPJ = (cnpj: string): boolean => {
  const cleaned = cnpj.replace(/\D/g, '');
  
  if (cleaned.length !== 14) return false;
  
  // Verifica se todos os dígitos são iguais
  if (/^(\d)\1{13}$/.test(cleaned)) return false;
  
  // Validação do primeiro dígito verificador
  let sum = 0;
  let weight = 2;
  for (let i = 11; i >= 0; i--) {
    sum += parseInt(cleaned.charAt(i)) * weight;
    weight++;
    if (weight === 10) weight = 2;
  }
  let remainder = sum % 11;
  const digit1 = remainder < 2 ? 0 : 11 - remainder;
  if (digit1 !== parseInt(cleaned.charAt(12))) return false;
  
  // Validação do segundo dígito verificador
  sum = 0;
  weight = 2;
  for (let i = 12; i >= 0; i--) {
    sum += parseInt(cleaned.charAt(i)) * weight;
    weight++;
    if (weight === 10) weight = 2;
  }
  remainder = sum % 11;
  const digit2 = remainder < 2 ? 0 : 11 - remainder;
  if (digit2 !== parseInt(cleaned.charAt(13))) return false;
  
  return true;
};

// Função para validar CPF ou CNPJ
export const validateCPFOrCNPJ = (document: string): { isValid: boolean; type: 'CPF' | 'CNPJ' | null } => {
  const cleaned = document.replace(/\D/g, '');
  
  if (cleaned.length === 11) {
    return { isValid: validateCPF(document), type: 'CPF' };
  } else if (cleaned.length === 14) {
    return { isValid: validateCNPJ(document), type: 'CNPJ' };
  }
  
  return { isValid: false, type: null };
};

// Função para detectar tipo de documento
export const detectDocumentType = (document: string): 'CPF' | 'CNPJ' | null => {
  const cleaned = document.replace(/\D/g, '');
  
  if (cleaned.length === 11) return 'CPF';
  if (cleaned.length === 14) return 'CNPJ';
  
  return null;
};

export const formatCNPJ = (cnpj: string): string => {
  const cleaned = cnpj.replace(/\D/g, '');
  if (cleaned.length === 14) {
    return cleaned.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
  }
  return cnpj;
};

export const formatCPF = (cpf: string): string => {
  const cleaned = cpf.replace(/\D/g, '');
  if (cleaned.length === 11) {
    return cleaned.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
  }
  return cpf;
};

// Função unificada para formatar CPF ou CNPJ
export const formatCPFOrCNPJ = (document: string): string => {
  const cleaned = document.replace(/\D/g, '');
  
  if (cleaned.length <= 11) {
    // Formatação de CPF
    return cleaned
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1-$2');
  } else if (cleaned.length <= 14) {
    // Formatação de CNPJ
    return cleaned
      .replace(/^(\d{2})(\d)/, '$1.$2')
      .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1/$2')
      .replace(/(\d{4})(\d)/, '$1-$2');
  }
  
  return document;
};

export const formatCEP = (cep: string): string => {
  const cleaned = cep.replace(/\D/g, '');
  if (cleaned.length === 8) {
    return cleaned.replace(/^(\d{5})(\d{3})$/, '$1-$2');
  }
  return cep;
};

export const formatPhone = (phone: string): string => {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 11) {
    return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  } else if (cleaned.length === 10) {
    return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  }
  return phone;
};

// BRAZILIAN_STATES moved to @/lib/clients

