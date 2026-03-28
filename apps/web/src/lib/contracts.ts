import api from "./api";
import { unwrapResponse } from "./api-helpers";

export interface ContractAttachment {
  id?: number;
  filename: string;
  original_filename: string;
  file_path?: string;
  file_size?: number;
  content_type?: string;
  uploaded_at?: string;
}

export interface Contract {
  id: number;
  contract_number?: string;
  title?: string;
  description?: string;
  contract_type?: string;
  client_id?: number;
  fornecedor_id?: number;
  client?: {
    id: number;
    razao_social?: string;
    cnpj?: string;
  };
  fornecedor?: {
    id: number;
    razao_social?: string;
    documento?: string;
  };
  contract_value?: number;
  monthly_value?: number;
  unit_type?: string;
  total_quantity?: number;
  consumed_quantity?: number;
  unit_price?: number;
  // Pricing for measurements (medições)
  price_per_ton?: number | string;
  iss_rate?: number | string;
  ir_rate?: number | string;
  start_date?: string;
  end_date?: string;
  signing_date?: string;
  status?: string;
  progress_percentage?: number;
  payment_terms?: string;
  delivery_terms?: string;
  billing_frequency?: string;
  observations?: string;
  contract_conditions?: string;
  renewal_terms?: string;
  notification_count?: number;
  alert_days_before_expiry?: number;
  auto_renewal?: boolean;
  renewal_period_months?: number;
  user_id?: number;
  attachments: ContractAttachment[];
  created_at?: string;
  updated_at?: string;
  valor_disposicao?: number;
  aliquota?: number;
  valor_cobrado?: number;
  local_coleta?: string;
}

export interface ContractList {
  id: number;
  contract_number?: string;
  title?: string;
  contract_type?: string;
  client_id?: number;
  client_name?: string;
  contract_value?: number;
  monthly_value?: number;
  total_quantity?: number;
  start_date?: string;
  end_date?: string;
  status?: string;
  progress_percentage?: number;
  created_at?: string;
  unit_type?: string;
}

export interface ContractSummary {
  total_contracts?: number;
  active_contracts?: number;
  expired_contracts?: number;
  total_value?: number;
  monthly_value?: number;
}

export interface ContractCreate {
  contract_number?: string;
  title?: string;
  description?: string;
  contract_type?: string;
  client_id?: number;
  fornecedor_id?: number;
  contract_value?: number;
  monthly_value?: number;
  unit_type?: string;
  total_quantity?: number;
  consumed_quantity?: number;
  unit_price?: number;
  start_date?: string;
  end_date?: string;
  signing_date?: string;
  status?: string;
  progress_percentage?: number;
  payment_terms?: string;
  delivery_terms?: string;
  billing_frequency?: string;
  observations?: string;
  contract_conditions?: string;
  renewal_terms?: string;
  notification_count?: number;
  alert_days_before_expiry?: number;
  auto_renewal?: boolean;
  renewal_period_months?: number;
  valor_disposicao?: number;
  aliquota?: number;
  valor_cobrado?: number;
  local_coleta?: string;
  valor_viagem?: number;
  valor_km_rodado?: number;
  price_per_ton?: number;
  iss_rate?: number;
  ir_rate?: number;
}

export interface ContractUpdate {
  contract_number?: string;
  title?: string;
  description?: string;
  contract_type?: string;
  client_id?: number;
  contract_value?: number;
  monthly_value?: number;
  unit_type?: string;
  total_quantity?: number;
  consumed_quantity?: number;
  unit_price?: number;
  start_date?: string;
  end_date?: string;
  signing_date?: string;
  status?: string;
  progress_percentage?: number;
  payment_terms?: string;
  delivery_terms?: string;
  billing_frequency?: string;
  observations?: string;
  contract_conditions?: string;
  renewal_terms?: string;
  notification_count?: number;
  alert_days_before_expiry?: number;
  auto_renewal?: boolean;
  renewal_period_months?: number;
  valor_disposicao?: number;
  aliquota?: number;
  valor_cobrado?: number;
  local_coleta?: string;
  valor_viagem?: number;
  valor_km_rodado?: number;
  price_per_ton?: number;
  iss_rate?: number;
  ir_rate?: number;
}

// API functions
export const contractsAPI = {
  // Get all contracts
  getContracts: async (params?: {
    skip?: number;
    limit?: number;
    client_id?: number;
    status?: string;
  }): Promise<Contract[]> => {
    const searchParams = new URLSearchParams();
    if (params?.skip !== undefined)
      searchParams.append("skip", params.skip.toString());
    if (params?.limit !== undefined)
      searchParams.append("limit", params.limit.toString());
    if (params?.client_id)
      searchParams.append("client_id", params.client_id.toString());
    if (params?.status) searchParams.append("status", params.status);

    const response = await api.get(
      `/api/v1/contracts?${searchParams.toString()}`
    );
    const data = unwrapResponse<{ items: Contract[]; total: number } | Contract[]>(response.data);
    if (data && typeof data === "object" && "items" in data) {
      return data.items;
    }
    return data as Contract[];
  },

  // Get contracts list (optimized for tables)
  getContractsList: async (params?: {
    skip?: number;
    limit?: number;
    client_id?: number;
    status?: string;
  }): Promise<{ items: ContractList[]; total: number }> => {
    const searchParams = new URLSearchParams();
    if (params?.skip !== undefined)
      searchParams.append("skip", params.skip.toString());
    if (params?.limit !== undefined)
      searchParams.append("limit", params.limit.toString());
    if (params?.client_id)
      searchParams.append("client_id", params.client_id.toString());
    if (params?.status) searchParams.append("status", params.status);

    const response = await api.get(
      `/api/v1/contracts?${searchParams.toString()}`
    );
    return unwrapResponse<{ items: ContractList[]; total: number }>(response.data);
  },

  // Get contract summary
  getContractsSummary: async (): Promise<ContractSummary> => {
    const response = await api.get("/api/v1/contracts/summary");
    return unwrapResponse<ContractSummary>(response.data);
  },

  // Get expiring contracts
  getExpiringContracts: async (daysAhead: number = 30): Promise<Contract[]> => {
    const response = await api.get(
      `/api/v1/contracts/expiring?days=${daysAhead}`
    );
    return unwrapResponse<Contract[]>(response.data);
  },

  // Get contract by ID
  getContract: async (id: number): Promise<Contract> => {
    const response = await api.get(`/api/v1/contracts/${id}`);
    return unwrapResponse<Contract>(response.data);
  },

  // Create contract
  createContract: async (contract: ContractCreate): Promise<Contract> => {
    const response = await api.post("/api/v1/contracts", contract);
    return unwrapResponse<Contract>(response.data);
  },

  // Update contract
  updateContract: async (
    id: number,
    contract: ContractUpdate
  ): Promise<Contract> => {
    const response = await api.patch(`/api/v1/contracts/${id}`, contract);
    return unwrapResponse<Contract>(response.data);
  },

  // Delete contract
  deleteContract: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/contracts/${id}`);
  },

  // REMOVED: updateContractProgress
  // This function was manually updating consumed_quantity, bypassing PostgreSQL triggers.
  // The triggers automatically manage consumed_quantity when measurements are created/updated/deleted.
  // This ensures data consistency and prevents double-counting issues.

  // Attachment operations
  uploadAttachment: async (
    contractId: number,
    file: File
  ): Promise<ContractAttachment> => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await api.post(
      `/api/v1/contracts/${contractId}/attachments`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return unwrapResponse<ContractAttachment>(response.data);
  },

  getAttachments: async (contractId: number): Promise<ContractAttachment[]> => {
    const response = await api.get(`/api/v1/contracts/${contractId}/attachments`);
    return unwrapResponse<ContractAttachment[]>(response.data);
  },

  downloadAttachment: async (contractId: number, attachmentId: number): Promise<Blob> => {
    const response = await api.get(
      `/api/v1/contracts/${contractId}/attachments/${attachmentId}`,
      {
        responseType: "blob",
      }
    );
    return response.data;
  },

  deleteAttachment: async (contractId: number, attachmentId: number): Promise<void> => {
    await api.delete(`/api/v1/contracts/${contractId}/attachments/${attachmentId}`);
  },
};

// Helper functions
export const formatCurrency = (value?: number): string => {
  if (!value) return "R$ 0,00";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString("pt-BR");
};

export const getStatusColor = (status: string): string => {
  switch (status.toLowerCase()) {
    case "ativo":
      return "bg-green-100 text-green-800";
    case "inativo":
      return "bg-gray-100 text-gray-800";
    case "suspenso":
      return "bg-yellow-100 text-yellow-800";
    case "encerrado":
      return "bg-red-100 text-red-800";
    case "vencido":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

export const getProgressColor = (percentage: number): string => {
  if (percentage >= 90) return "bg-red-500";
  if (percentage >= 70) return "bg-yellow-500";
  if (percentage >= 50) return "bg-blue-500";
  return "bg-green-500";
};

export const isContractExpiring = (
  endDate: string,
  alertDays: number = 30
): boolean => {
  const end = new Date(endDate);
  const now = new Date();
  const diffTime = end.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays <= alertDays && diffDays >= 0;
};

export const isContractExpired = (endDate: string): boolean => {
  const end = new Date(endDate);
  const now = new Date();
  return end < now;
};

export default contractsAPI;
