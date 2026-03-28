import { createAxiosInstance } from './axios-config';
import { unwrapResponse } from './api-helpers';
import type { Contract } from './contracts';

const api = createAxiosInstance();

export interface ContractInfo {
  id: number;
  clientId?: number;
  clientName?: string;
  contractType?: string;
  pricePerTon?: string;
  valor_disposicao?: string;  // Valor de disposição final (fallback para pricePerTon) - kept as-is for compatibility
  issRate?: string;
  irRate?: string;
  totalQuantity?: string;
  consumedQuantity?: string;
  remainingQuantity?: string;
  progressPercentage?: number;
  status?: string;
  startDate?: string;
  endDate?: string;
}

export interface MeasurementAttachment {
  id: number;
  measurement_id: number;
  filename: string;
  original_filename: string;
  file_path: string;
  file_size?: number;
  content_type?: string;
  uploaded_at: string;
}

export interface Measurement {
  id: number;
  contract_id?: number;
  client: string;
  contractDate: string;
  time: string;
  ticket: string;
  netWeight: number | string;  // Backend pode retornar string ou number
  finalDisp: number | string;  // Backend pode retornar string ou number
  amountToPay: number | string;  // Backend retorna number, mas pode vir como string
  aliquot: string;
  iss: number | string;  // Backend retorna number, mas pode vir como string
  ir: number | string;  // Backend retorna number, mas pode vir como string
  driver: string;
  driver_id: number | null;
  plate: string;
  km?: string;
  custoViagem?: number | string;  // Backend pode retornar string ou number
  observations?: string;
  status: string;
  contract?: Contract;
  created_at: string;
  attachments?: MeasurementAttachment[];
}

export interface MeasurementCreate {
  contract_id?: number;
  client: string;
  contract_date: string;
  time: string;
  ticket: string;
  net_weight: number;
  final_disposition: string;
  amount_to_pay: string;
  aliquot: string;
  iss: string;
  ir: string;
  driver: string;
  driver_id: number | null;
  plate: string;
  km?: string;
  custoViagem?: number;
  observations?: string;
  status?: string;
}

export interface MeasurementUpdate {
  contract_id?: number;
  client?: string;
  contract_date?: string;
  time?: string;
  ticket?: string;
  net_weight?: number;
  final_disposition?: string;
  amount_to_pay?: string;
  aliquot?: string;
  iss?: string;
  ir?: string;
  driver?: string;
  driver_id?: number | null;
  plate?: string;
  km?: string;
  km_inicial?: number;
  km_final?: number;
  custoViagem?: number;
  observations?: string;
  status?: string;
}

export interface MeasurementFilters {
  search?: string;
  skip?: number;
  limit?: number;
  date?: string;
  startDate?: string;
  endDate?: string;
  client?: string;
  driver?: string;
}

// Mapeamento completo de campos camelCase para snake_case
const fieldMapping: Record<string, string> = {
  contractId: 'contract_id',
  contractDate: 'contract_date',
  netWeight: 'net_weight',
  finalDisp: 'final_disposition',
  amountToPay: 'amount_to_pay',
  driverId: 'driver_id',
  custoViagem: 'custo_viagem',
  createdAt: 'created_at',
  clientId: 'client_id',
  clientName: 'client_name',
  contractType: 'contract_type',
  pricePerTon: 'price_per_ton',
  issRate: 'iss_rate',
  irRate: 'ir_rate',
  totalQuantity: 'total_quantity',
  consumedQuantity: 'consumed_quantity',
  remainingQuantity: 'remaining_quantity',
  progressPercentage: 'progress_percentage',
  startDate: 'start_date',
  endDate: 'end_date',
  measurementId: 'measurement_id',
  originalFilename: 'original_filename',
  filePath: 'file_path',
  fileSize: 'file_size',
  contentType: 'content_type',
  uploadedAt: 'uploaded_at',
};

// Mapeamento reverso de snake_case para camelCase
const reverseFieldMapping: Record<string, string> = Object.fromEntries(
  Object.entries(fieldMapping).map(([key, value]) => [value, key])
);

// Função para converter campos camelCase para snake_case
const convertFieldsToSnakeCase = (data: Record<string, any>): Record<string, any> => {
  const converted: Record<string, any> = {};

  for (const [key, value] of Object.entries(data)) {
    const snakeCaseKey = fieldMapping[key] || key;
    converted[snakeCaseKey] = value;
  }

  return converted;
};

// Função para converter campos snake_case para camelCase
const convertFieldsToCamelCase = (data: Record<string, any>): Record<string, any> => {
  console.log('🔧 convertFieldsToCamelCase - Input:', data);
  const converted: Record<string, any> = {};

  for (const [key, value] of Object.entries(data)) {
    const camelCaseKey = reverseFieldMapping[key] || key;
    console.log(`🔧 Converting: ${key} -> ${camelCaseKey} = ${value}`);
    converted[camelCaseKey] = value;
  }

  console.log('🔧 convertFieldsToCamelCase - Output:', converted);
  return converted;
};

// Convert API response to frontend format
const convertMeasurementFromAPI = (apiMeasurement: Record<string, unknown>): Measurement => {
  const contractData = apiMeasurement.contract as any;
  const clientName = contractData?.client?.razao_social
    ? contractData.client.razao_social
    : (apiMeasurement.client as string || `Cliente ${contractData?.client_id}`);

  return {
    id: apiMeasurement.id as number,
    contract_id: apiMeasurement.contract_id as number,
    client: clientName,
    contractDate: apiMeasurement.contract_date as string,
    time: apiMeasurement.time as string,
    ticket: apiMeasurement.ticket as string,
    netWeight: apiMeasurement.net_weight as string,
    finalDisp: apiMeasurement.final_disposition as string,
    amountToPay: apiMeasurement.amount_to_pay as number | string,  // Backend retorna number (float)
    aliquot: apiMeasurement.aliquot as string,
    iss: apiMeasurement.iss as number | string,  // Backend retorna number (float)
    ir: apiMeasurement.ir as number | string,  // Backend retorna number (float)
    driver: apiMeasurement.driver as string,
    driver_id: apiMeasurement.driver_id as number | null,
    plate: apiMeasurement.plate as string,
    km: apiMeasurement.km as string,
    custoViagem: apiMeasurement.custo_viagem as number,
    observations: apiMeasurement.observations as string,
    status: apiMeasurement.status as string,
    contract: contractData,
    created_at: apiMeasurement.created_at as string,
    attachments: (apiMeasurement.attachments as MeasurementAttachment[]) || [],
  };
};

export const measurementService = {
  async getMeasurements(filters: MeasurementFilters = {}): Promise<Measurement[]> {
    const response = await api.get('/api/v1/measurements', { params: filters });
    const data = unwrapResponse<Record<string, unknown>[]>(response.data);
    return data.map(convertMeasurementFromAPI);
  },

  async getUniqueDrivers(): Promise<string[]> {
    const response = await api.get('/api/v1/measurements/unique-drivers');
    return unwrapResponse<string[]>(response.data);
  },

  async getUniquePlates(): Promise<string[]> {
    const response = await api.get('/api/v1/measurements/unique-plates');
    return unwrapResponse<string[]>(response.data);
  },

  async getUniqueClients(): Promise<string[]> {
    const response = await api.get('/api/v1/measurements/unique-clients');
    return unwrapResponse<string[]>(response.data);
  },

  async getMeasurement(id: number): Promise<Measurement> {
    const response = await api.get(`/api/v1/measurements/${id}`);
    const data = unwrapResponse<Record<string, unknown>>(response.data);
    return convertMeasurementFromAPI(data);
  },

  async createMeasurement(measurement: MeasurementCreate, files: File[] = []): Promise<Measurement> {
    const formData = new FormData();

    // Converter campos para snake_case antes de adicionar ao FormData
    const convertedMeasurement = convertFieldsToSnakeCase(measurement);

    for (const key in convertedMeasurement) {
      if (Object.prototype.hasOwnProperty.call(convertedMeasurement, key)) {
        const value = convertedMeasurement[key];
        if (value !== undefined && value !== null) {
          formData.append(key, String(value));
        }
      }
    }

    files.forEach(file => {
      formData.append("attachments", file);
    });

    const response = await api.post("/api/v1/measurements", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    const data = unwrapResponse<Record<string, unknown>>(response.data);
    return convertMeasurementFromAPI(data);
  },

  async updateMeasurement(id: number, measurement: MeasurementUpdate, files: File[] = []): Promise<Measurement> {
    const formData = new FormData();

    // Converter campos para snake_case antes de adicionar ao FormData
    const convertedMeasurement = convertFieldsToSnakeCase(measurement);

    for (const key in convertedMeasurement) {
      if (Object.prototype.hasOwnProperty.call(convertedMeasurement, key)) {
        const value = convertedMeasurement[key];
        if (value !== undefined && value !== null) {
          formData.append(key, String(value));
        }
      }
    }

    files.forEach(file => {
      formData.append("attachments", file);
    });

    const response = await api.put(`/api/v1/measurements/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    const data = unwrapResponse<Record<string, unknown>>(response.data);
    return convertMeasurementFromAPI(data);
  },

  async deleteMeasurement(id: number): Promise<void> {
    await api.delete(`/api/v1/measurements/${id}`);
  },

  async bulkDeleteMeasurements(ids: number[]): Promise<void> {
    await api.delete('/api/v1/measurements/bulk', { data: { ids } });
  },

  // Enviar medições selecionadas para o financeiro como contas a receber
  async sendMeasurementsToFinanceiro(measurements: Measurement[]): Promise<void> {
    const accounts = measurements.map(measurement => ({
      transaction_type: 'Receita',
      responsible: measurement.client,
      value: parseFloat(measurement.amountToPay.replace(',', '.')) || 0,
      due_date: new Date().toISOString(),
      provider: measurement.client,
      account_type: 'receber',
      description: `Medição - Ticket: ${measurement.ticket} - ${measurement.finalDisp}kg`,
      reference_number: measurement.ticket,
      category: 'Medições',
      cost_center: 'Operacional'
    }));

    // Criar todas as contas no financeiro
    for (const account of accounts) {
      await api.post('/api/v1/financeiro/contas', account);
    }
  },

  async uploadMeasurementAttachments(measurementId: number, files: File[]): Promise<MeasurementAttachment[]> {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });

    const response = await api.post(`/api/v1/measurements/${measurementId}/attachments`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return unwrapResponse<MeasurementAttachment[]>(response.data);
  },

  async getMeasurementAttachments(measurementId: number): Promise<MeasurementAttachment[]> {
    const response = await api.get(`/api/v1/measurements/${measurementId}/attachments`);
    return unwrapResponse<MeasurementAttachment[]>(response.data);
  },

  async downloadMeasurementAttachment(measurementId: number, attachmentId: number): Promise<Blob> {
    const response = await api.get(`/api/v1/measurements/${measurementId}/attachments/${attachmentId}/download`, {
      responseType: 'blob',
    });
    return response.data;
  },

  async deleteMeasurementAttachment(measurementId: number, attachmentId: number): Promise<void> {
    await api.delete(`/api/v1/measurements/${measurementId}/attachments/${attachmentId}`);
  },

  async downloadAttachmentWithName(measurementId: number, attachment: MeasurementAttachment): Promise<void> {
    try {
      const blob = await this.downloadMeasurementAttachment(measurementId, attachment.id);

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = attachment.original_filename;
      document.body.appendChild(link);
      link.click();

      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erro ao fazer download do anexo:', error);
      throw error;
    }
  },

  async getContractInfo(contractId: number): Promise<ContractInfo> {
    const response = await api.get<Record<string, any>>(`/api/v1/measurements/contract-info/${contractId}`);
    const data = unwrapResponse<Record<string, any>>(response.data);
    return convertFieldsToCamelCase(data) as ContractInfo;
  },
};
