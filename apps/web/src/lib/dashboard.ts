import api from './api';
import { unwrapResponse } from './api-helpers';

// Dashboard Route interfaces
export interface DashboardRoute {
  id: number;
  origin: string;
  destination: string;
  company: string;
  driver: string;
  vehicle_plate: string;
  weight_tons: string;
  status: string;
  estimated_duration?: string;
  observations?: string;
  user_id: number;
  created_at: string;
  updated_at?: string;
}

export interface DashboardRouteCreate {
  origin: string;
  destination: string;
  company: string;
  driver: string;
  vehicle_plate: string;
  weight_tons: string;
  status?: string;
  estimated_duration?: string;
  observations?: string;
}

// Dashboard Contract interfaces
export interface DashboardContract {
  id: number;
  client_name: string;
  title?: string;
  contract_value: string;
  monthly_value: string;
  start_date: string;
  end_date: string;
  status: string;
  profit_percentage: string;
  description?: string;
  observations?: string;
  user_id: number;
  created_at: string;
  updated_at?: string;
}

export interface DashboardContractCreate {
  client_name: string;
  contract_value: string;
  monthly_value: string;
  start_date: string;
  end_date: string;
  status?: string;
  profit_percentage?: string;
  description?: string;
  observations?: string;
}

// Dashboard Waste Type interfaces
export interface DashboardWasteType {
  id: number;
  name: string;
  quantity_tons: string;
  collection_date: string;
  location: string;
  client_name: string;
  color_code?: string;
  observations?: string;
  user_id: number;
  created_at: string;
  updated_at?: string;
}

export interface DashboardWasteTypeCreate {
  name: string;
  quantity_tons: string;
  collection_date: string;
  location: string;
  client_name: string;
  color_code?: string;
  observations?: string;
}

// Dashboard Client Location interfaces
export interface DashboardClientLocation {
  id: number;
  state: string;
  city: string;
  client_count: number;
  observations?: string;
  user_id: number;
  created_at: string;
  updated_at?: string;
}

export interface DashboardClientLocationCreate {
  state: string;
  city: string;
  client_count?: number;
  observations?: string;
}

// Payment Method interfaces
export interface PaymentMethod {
  id: number;
  name: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface PaymentMethodCreate {
  name: string;
  description?: string;
  is_active?: boolean;
}

// Transaction interfaces
export interface Transaction {
  id: number;
  transaction_type: string;
  category: string;
  amount: string;
  percentage: string;
  description?: string;
  transaction_date: string;
  payment_method_id?: number;
  payment_method?: PaymentMethod;
  is_installment: boolean;
  installments?: Installment[];
  user_id: number;
  created_at: string;
  updated_at?: string;
}

export interface TransactionCreate {
  transaction_type: string;
  category: string;
  amount: string;
  percentage?: string;
  description?: string;
  transaction_date: string;
  payment_method_id?: number;
  is_installment?: boolean;
  installments?: InstallmentCreate[];
  cost_center_id?: number;
  bank_account_id?: number;
  reference_number?: string;
}
export interface TransactionAttachment {
  id: number;
  transaction_id: number;
  filename: string;
  original_filename: string;
  file_path: string;
  file_size?: number;
  content_type?: string;
  uploaded_at: string;
}

// Transaction Attachments Service
export const transactionAttachmentsService = {
  uploadAttachment: async (transactionId: number, file: File): Promise<TransactionAttachment> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post(
      `/api/v1/financeiro/contas/${transactionId}/attachments`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    return response.data;
  },

  validateFile: (file: File): { valid: boolean; error?: string } => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
    ];

    if (file.size > maxSize) {
      return { valid: false, error: 'Arquivo muito grande. Máximo 10MB.' };
    }

    if (!allowedTypes.includes(file.type)) {
      return {
        valid: false,
        error: 'Tipo de arquivo não permitido. Use: JPG, PNG, GIF, PDF, DOC, DOCX, TXT.'
      };
    }

    return { valid: true };
  },

  formatFileSize: (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

   getAttachments: async (transactionId: number): Promise<TransactionAttachment[]> => {
    try {
      const response = await api.get(`/api/v1/financeiro/contas/${transactionId}/attachments`);
      return unwrapResponse(response.data);
    } catch (error: any) {
      if (error.response?.status === 404) {
        return [];
      }
      throw error;
    }
  },

  deleteAttachment: async (transactionId: number, attachmentId: number): Promise<void> => {
    await api.delete(`/api/v1/financeiro/contas/${transactionId}/attachments/${attachmentId}`);
  },
};

export interface Installment {
  id: number;
  transaction_id: number;
  installment_number: number;
  amount: string;
  due_date: string;
  status: string;
  paid_at?: string;
  created_at: string;
  updated_at?: string;
}

export interface InstallmentCreate {
  installment_number: number;
  amount: string;
  due_date: string;
  status?: string;
}


// Dashboard Routes Service — mapped to Operations BC
export const dashboardRoutesService = {
  getRoutes: async (): Promise<DashboardRoute[]> => {
    const response = await api.get('/api/v1/operations');
    return unwrapResponse(response.data);
  },

  createRoute: async (route: DashboardRouteCreate): Promise<DashboardRoute> => {
    const response = await api.post('/api/v1/operations', route);
    return unwrapResponse(response.data);
  },

  updateRoute: async (id: number, route: Partial<DashboardRouteCreate>): Promise<DashboardRoute> => {
    const response = await api.put(`/api/v1/operations/${id}`, route);
    return unwrapResponse(response.data);
  },

  deleteRoute: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/operations/${id}`);
  },
};

// Dashboard Contracts Service — mapped to Contracts BC
export const dashboardContractsService = {
  getContracts: async (params?: {
    skip?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Promise<DashboardContract[]> => {
    const response = await api.get('/api/v1/contracts', { params });
    return unwrapResponse(response.data);
  },

  createContract: async (contract: DashboardContractCreate): Promise<DashboardContract> => {
    const response = await api.post('/api/v1/contracts', contract);
    return unwrapResponse(response.data);
  },

  updateContract: async (id: number, contract: Partial<DashboardContractCreate>): Promise<DashboardContract> => {
    const response = await api.patch(`/api/v1/contracts/${id}`, contract);
    return unwrapResponse(response.data);
  },

  deleteContract: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/contracts/${id}`);
  },
};

// Dashboard Waste Types Service
export const dashboardWasteTypesService = {
  getWasteTypes: async (): Promise<DashboardWasteType[]> => {
    const response = await api.get('/api/v1/dashboard/waste-types');
    return unwrapResponse(response.data);
  },

  createWasteType: async (wasteType: DashboardWasteTypeCreate): Promise<DashboardWasteType> => {
    const response = await api.post('/api/v1/dashboard/waste-types', wasteType);
    return unwrapResponse(response.data);
  },

  updateWasteType: async (id: number, wasteType: Partial<DashboardWasteTypeCreate>): Promise<DashboardWasteType> => {
    const response = await api.put(`/api/v1/dashboard/waste-types/${id}`, wasteType);
    return unwrapResponse(response.data);
  },

  deleteWasteType: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/dashboard/waste-types/${id}`);
  },
};

// Dashboard Client Locations Service
export const dashboardClientLocationsService = {
  getClientLocations: async (): Promise<DashboardClientLocation[]> => {
    const response = await api.get('/api/v1/dashboard/client-locations/entries');
    return unwrapResponse(response.data);
  },

  createClientLocation: async (location: DashboardClientLocationCreate): Promise<DashboardClientLocation> => {
    const response = await api.post('/api/v1/dashboard/client-locations/entries', location);
    return unwrapResponse(response.data);
  },

  updateClientLocation: async (id: number, location: Partial<DashboardClientLocationCreate>): Promise<DashboardClientLocation> => {
    const response = await api.put(`/api/v1/dashboard/client-locations/entries/${id}`, location);
    return unwrapResponse(response.data);
  },

  deleteClientLocation: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/dashboard/client-locations/entries/${id}`);
  },
};

// Payment Methods Service — mapped to Finance BC
export const paymentMethodsService = {
  getPaymentMethods: async (): Promise<PaymentMethod[]> => {
    const response = await api.get('/api/v1/financeiro/payment-methods');
    return unwrapResponse(response.data);
  },

  createPaymentMethod: async (paymentMethod: PaymentMethodCreate): Promise<PaymentMethod> => {
    const response = await api.post('/api/v1/financeiro/payment-methods', paymentMethod);
    return unwrapResponse(response.data);
  },

  updatePaymentMethod: async (id: number, paymentMethod: Partial<PaymentMethodCreate>): Promise<PaymentMethod> => {
    const response = await api.put(`/api/v1/financeiro/payment-methods/${id}`, paymentMethod);
    return unwrapResponse(response.data);
  },

  deletePaymentMethod: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/financeiro/payment-methods/${id}`);
  },
};

// Transactions Service — mapped to Finance accounts
export const transactionsService = {
  getTransactions: async (): Promise<Transaction[]> => {
    const response = await api.get('/api/v1/financeiro/contas');
    const data = response.data?.data ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  createTransaction: async (transaction: TransactionCreate): Promise<Transaction> => {
    const response = await api.post('/api/v1/financeiro/contas', transaction);
    return response.data;
  },

  updateTransaction: async (id: number, transaction: Partial<TransactionCreate>): Promise<Transaction> => {
    const response = await api.put(`/api/v1/financeiro/contas/${id}`, transaction);
    return response.data;
  },

  deleteTransaction: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/financeiro/contas/${id}`);
  },
};
