import api from "@/lib/api";
import { unwrapResponse } from "./api-helpers";

export interface Vehicle {
  id: number;
  marca: string;
  montadora?: string;
  modelo: string;
  ano?: number;
  placa: string;
  chassi: string;
  renavam: string;
  status_ipva: "Pago" | "Pendente" | "Isento" | "Parcelado";
  status_antt?: "Pago" | "Pendente" | "Isento" | "Parcelado";
  status_tacografo?: "Pago" | "Pendente" | "Isento" | "Parcelado";
  data_vencimento?: string;
  data_vencimento2?: string;
  data_vencimento3?: string;
  observacoes?: string;
  status: string;
  created_at: string;
  updated_at?: string;
}

export interface VehicleCreate {
  marca: string;
  montadora?: string;
  modelo: string;
  ano?: number;
  placa: string;
  chassi: string;
  renavam: string;
  status_ipva: "Pago" | "Pendente" | "Isento" | "Parcelado";
  status_antt?: "Pago" | "Pendente" | "Isento" | "Parcelado";
  status_tacografo?: "Pago" | "Pendente" | "Isento" | "Parcelado";
  data_vencimento?: string;
  data_vencimento2?: string;
  data_vencimento3?: string;
  observacoes?: string;
  status?: string;
}

export interface VehicleUpdate {
  marca?: string;
  montadora?: string;
  modelo?: string;
  ano?: number;
  placa?: string;
  chassi?: string;
  renavam?: string;
  status_ipva?: "Pago" | "Pendente" | "Isento" | "Parcelado";
  status_antt?: "Pago" | "Pendente" | "Isento" | "Parcelado";
  status_tacografo?: "Pago" | "Pendente" | "Isento" | "Parcelado";
  data_vencimento?: string;
  data_vencimento2?: string;
  data_vencimento3?: string;
  observacoes?: string;
  status?: string;
}

export const vehicleService = {
  getVehicles: async (params?: {
    skip?: number;
    limit?: number;
    status?: string;
    search?: string;
  }) => {
    const response = await api.get<Vehicle[]>("/api/v1/fleet/vehicles", { params });
    return unwrapResponse<Vehicle[]>(response.data);
  },
  getVehicle: async (id: number) => {
    const response = await api.get<Vehicle>(`/api/v1/fleet/vehicles/${id}`);
    return unwrapResponse<Vehicle>(response.data);
  },
  createVehicle: async (vehicleData: VehicleCreate) => {
    const response = await api.post<Vehicle>("/api/v1/fleet/vehicles", vehicleData);
    return unwrapResponse<Vehicle>(response.data);
  },
  updateVehicle: async (id: number, vehicleData: Partial<VehicleUpdate>) => {
    const response = await api.put<Vehicle>(
      `/api/v1/fleet/vehicles/${id}`,
      vehicleData
    );
    return unwrapResponse<Vehicle>(response.data);
  },
  deleteVehicle: async (id: number) => {
    const response = await api.delete(`/api/v1/fleet/vehicles/${id}`);
    return unwrapResponse(response.data);
  },
};

// Implement interfaces
export interface Implement {
  id: number;
  modelo: string;
  montadora: string;
  tipo: string;
  placa?: string;
  chassi: string;
  renavam?: string;
  ano?: string;
  veiculo_id?: number;
  veiculo?: Vehicle;
  observacoes?: string;
  status: string;
  created_at: string;
  updated_at?: string;
}

export interface ImplementCreate {
  modelo: string;
  montadora: string;
  tipo: string;
  placa?: string;
  chassi: string;
  renavam?: string;
  ano?: string;
  status_ipva: string;
  status_antt?: string;
  data_vencimento?: string;
  data_vencimento2?: string;
  veiculo_id?: number;
  observacoes?: string;
  status?: string;
}

export interface ImplementUpdate {
  modelo?: string;
  montadora?: string;
  tipo?: string;
  placa?: string;
  chassi?: string;
  renavam?: string;
  ano?: string;
  status_ipva: string;
  status_antt?: string;
  data_vencimento?: string;
  data_vencimento2?: string;
  veiculo_id?: number;
  observacoes?: string;
  status?: string;
}

export const implementService = {
  getImplements: async (params?: {
    skip?: number;
    limit?: number;
    status?: string;
    search?: string;
  }) => {
    const response = await api.get<Implement[]>("/api/v1/fleet/implements", {
      params,
    });
    return unwrapResponse<Implement[]>(response.data);
  },
  getImplement: async (id: number) => {
    const response = await api.get<Implement>(`/api/v1/fleet/implements/${id}`);
    return unwrapResponse<Implement>(response.data);
  },
  createImplement: async (implementData: ImplementCreate) => {
    const response = await api.post<Implement>(
      "/api/v1/fleet/implements",
      implementData
    );
    return unwrapResponse<Implement>(response.data);
  },
  updateImplement: async (
    id: number,
    implementData: Partial<ImplementUpdate>
  ) => {
    const response = await api.put<Implement>(
      `/api/v1/fleet/implements/${id}`,
      implementData
    );
    return unwrapResponse<Implement>(response.data);
  },
  deleteImplement: async (id: number) => {
    const response = await api.delete(`/api/v1/fleet/implements/${id}`);
    return unwrapResponse(response.data);
  },

  // Attachment methods
  uploadAttachments: async (implementId: number, files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("files", file);
    });

    const response = await api.post(
      `/api/v1/fleet/implements/${implementId}/attachments`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return unwrapResponse(response.data);
  },

  getAttachments: async (implementId: number) => {
    const response = await api.get(
      `/api/v1/fleet/implements/${implementId}/attachments`
    );
    return unwrapResponse(response.data);
  },

  deleteAttachment: async (implementId: number, attachmentId: number) => {
    const response = await api.delete(
      `/api/v1/fleet/implements/${implementId}/attachments/${attachmentId}`
    );
    return unwrapResponse(response.data);
  },

  downloadAttachment: async (
    implementId: number,
    attachmentId: number,
    filename: string
  ) => {
    const response = await api.get(
      `/api/v1/fleet/implements/${implementId}/attachments/${attachmentId}/download`,
      { responseType: "blob" }
    );

    // Create blob link to download
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

// Comment interfaces
export interface Comment {
  id: number;
  text: string;
  implement_id?: number;
  user_id: number;
  user: {
    id: number;
    name: string;
    email: string;
    cpf: string;
    role: string;
    status: string;
    permissions: string;
  };
  created_at: string;
  updated_at?: string;
}

export interface CommentCreate {
  text: string;
  implement_id?: number;
}

export interface CommentUpdate {
  text?: string;
}

export const commentService = {
  getCommentsByImplement: async (
    implementId: number,
    params?: { skip?: number; limit?: number }
  ) => {
    const response = await api.get<Comment[]>(
      `/api/v1/fleet/implements/${implementId}/comments`,
      { params }
    );
    return unwrapResponse<Comment[]>(response.data);
  },
  createComment: async (implementId: number, commentData: CommentCreate) => {
    const response = await api.post<Comment>(
      `/api/v1/fleet/implements/${implementId}/comments`,
      commentData
    );
    return unwrapResponse<Comment>(response.data);
  },
  updateComment: async (commentId: number, commentData: CommentUpdate) => {
    const response = await api.put<Comment>(
      `/api/v1/fleet/comments/${commentId}`,
      commentData
    );
    return unwrapResponse<Comment>(response.data);
  },
  deleteComment: async (commentId: number) => {
    const response = await api.delete(`/api/v1/fleet/comments/${commentId}`);
    return unwrapResponse(response.data);
  },
};

// Driver interfaces
export interface Driver {
  id: number;
  nome: string;
  cpf: string;
  endereco: string;
  telefone: string;
  email?: string;
  password?: string;
  cnh: string;
  vencimento_cnh?: string;
  laudo_toxicologico: "Aprovado" | "Reprovado" | "Nao Aplicável";
  observacoes?: string;
  status: "Ativo" | "Inativo";
  created_at: string;
  updated_at?: string;

  rua?: string;
  numcnh?: string;
  vencimento_mopp?: string;
  vencimento_laudo?: string;
  mopp: "Aprovado" | "Reprovado"  | "Nao Aplicável";
}

export interface DriverCreate {
  nome: string;
  cpf: string;
  cidade: string;
  cep: string;
  numero: string;
  estado: string;
  telefone: string;
  email?: string;
  password?: string;
  cnh: string;
  vencimento_cnh?: string;
  laudo_toxicologico: "Aprovado" | "Reprovado" | "Nao Aplicável";
  observacoes?: string;
  status?: "Ativo" | "Inativo";

  rua?: string;
  numcnh?: string;
  vencimento_mopp?: string;
  vencimento_laudo?: string;
  mopp: "Aprovado" | "Reprovado" | "Nao Aplicável";
}

export interface DriverUpdate {
  nome?: string;
  cpf?: string;
  endereco?: string;
  telefone?: string;
  email?: string;
  password?: string;
  cnh?: string;
  vencimento_cnh?: string;
  laudo_toxicologico?: "Aprovado" | "Reprovado" | "Nao Aplicável";
  observacoes?: string;
  status?: "Ativo" | "Inativo";

  rua?: string;
  numcnh?: string;
  vencimento_mopp?: string;
  vencimento_laudo?: string;
  mopp: "Aprovado" | "Reprovado" | "Nao Aplicável";
}

export const driverService = {
  getDrivers: async (params?: {
    skip?: number;
    limit?: number;
    status?: string;
    search?: string;
  }) => {
    const response = await api.get<Driver[]>("/api/v1/fleet/drivers", { params });
    return unwrapResponse<Driver[]>(response.data);
  },
  getDriver: async (id: number) => {
    const response = await api.get<Driver>(`/api/v1/fleet/drivers/${id}`);
    return unwrapResponse<Driver>(response.data);
  },
  createDriver: async (driverData: DriverCreate) => {
    const response = await api.post<Driver>("/api/v1/fleet/drivers", driverData);
    return unwrapResponse<Driver>(response.data);
  },
  updateDriver: async (id: number, driverData: Partial<DriverUpdate>) => {
    const response = await api.put<Driver>(
      `/api/v1/fleet/drivers/${id}`,
      driverData
    );
    return unwrapResponse<Driver>(response.data);
  },
  deleteDriver: async (id: number) => {
    const response = await api.delete(`/api/v1/fleet/drivers/${id}`);
    return unwrapResponse(response.data);
  },

  // Attachment methods
  uploadAttachments: async (driverId: number, files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("files", file);
    });

    const response = await api.post(
      `/api/v1/fleet/drivers/${driverId}/attachments`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return unwrapResponse(response.data);
  },

  getAttachments: async (driverId: number) => {
    const response = await api.get(`/api/v1/fleet/drivers/${driverId}/attachments`);
    return unwrapResponse(response.data);
  },

  deleteAttachment: async (driverId: number, attachmentId: number) => {
    const response = await api.delete(
      `/api/v1/fleet/drivers/${driverId}/attachments/${attachmentId}`
    );
    return unwrapResponse(response.data);
  },

  downloadAttachment: async (
    driverId: number,
    attachmentId: number,
    filename: string
  ) => {
    const response = await api.get(
      `/api/v1/fleet/drivers/${driverId}/attachments/${attachmentId}/download`,
      { responseType: "blob" }
    );

    // Create blob link to download
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
