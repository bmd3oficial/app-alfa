import api from "@/lib/api";
import { unwrapResponse } from "./api-helpers";

export interface SupplyAttachment {
  id: number;
  filename: string;
  original_filename: string;
  file_size?: number;
  content_type?: string;
  supply_id: number;
  uploaded_at?: string;
}

export interface Supply {
  id: number;
  fornecedor: string;
  data_hora: string;
  placa: string;
  motorista: string;
  km: string;
  cliente?: string;
  anexos?: string;
  observacoes?: string;
  status: string;
  created_at: string;
  updated_at?: string;
  attachments?: SupplyAttachment[];
  cost_center_id?: number;
}

export interface SupplyCreate {
  fornecedor: string;
  data_hora: string;
  placa: string;
  motorista: string;
  km: string;
  cliente?: string;
  anexos?: string;
  observacoes?: string;
  status?: string;
  cost_center_id?: string;
}

export interface SupplyUpdate {
  fornecedor?: string;
  dataHora?: string;
  placa?: string;
  motorista?: string;
  km?: string;
  cliente?: string;
  anexos?: string;
  observacoes?: string;
  status?: string;
}

class SupplyService {
  async getSupplies(params?: {
    skip?: number;
    limit?: number;
    status?: string;
    search?: string;
    cost_center_id?: number;
  }): Promise<Supply[]> {
    const response = await api.get<{ success: boolean; data: Supply[] } | Supply[]>("/api/v1/fleet/supplies", {
      params,
    });
    return unwrapResponse<Supply[]>(response.data);
  }

  async getSupply(id: number): Promise<Supply> {
    const response = await api.get(`/api/v1/fleet/supplies/${id}`);
    return unwrapResponse<Supply>(response.data);
  }

  async createSupply(supply: SupplyCreate): Promise<Supply> {
    const response = await api.post("/api/v1/fleet/supplies", supply);
    return unwrapResponse<Supply>(response.data);
  }

  async updateSupply(id: number, supply: SupplyUpdate): Promise<Supply> {
    const response = await api.put(
      `/api/v1/fleet/supplies/${id}`,
      supply
    );
    return unwrapResponse<Supply>(response.data);
  }

  async deleteSupply(id: number): Promise<void> {
    await api.delete(`/api/v1/fleet/supplies/${id}`);
  }

  async getSupplyComments(supplyId: number): Promise<unknown[]> {
    const response = await api.get(
      `/api/v1/fleet/supplies/${supplyId}/comments`
    );
    return unwrapResponse<unknown[]>(response.data);
  }

  async createSupplyComment(
    supplyId: number,
    comment: { text: string }
  ): Promise<unknown> {
    const response = await api.post(
      `/api/v1/fleet/supplies/${supplyId}/comments`,
      comment
    );
    return unwrapResponse<unknown>(response.data);
  }

  // Attachment methods
  async uploadAttachments(
    supplyId: number,
    files: File[]
  ): Promise<SupplyAttachment[]> {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("files", file);
    });

    const response = await api.post(
      `/api/v1/fleet/supplies/${supplyId}/attachments`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return unwrapResponse<SupplyAttachment[]>(response.data);
  }

  async getAttachments(supplyId: number): Promise<SupplyAttachment[]> {
    const response = await api.get(
      `/api/v1/fleet/supplies/${supplyId}/attachments`
    );
    return unwrapResponse<SupplyAttachment[]>(response.data);
  }

  async deleteAttachment(
    supplyId: number,
    attachmentId: number
  ): Promise<void> {
    await api.delete(
      `/api/v1/fleet/supplies/${supplyId}/attachments/${attachmentId}`
    );
  }

  async downloadAttachment(
    supplyId: number,
    attachmentId: number,
    filename: string
  ): Promise<void> {
    const response = await api.get(
      `/api/v1/fleet/supplies/${supplyId}/attachments/${attachmentId}/download`,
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
  }

  // Comment methods
  async getComments(supplyId: number, skip = 0, limit = 100) {
    const response = await api.get(
      `/api/v1/fleet/supplies/${supplyId}/comments`,
      {
        params: { skip, limit },
      }
    );
    return unwrapResponse<unknown[]>(response.data);
  }

  async createComment(supplyId: number, text: string) {
    const response = await api.post(
      `/api/v1/fleet/supplies/${supplyId}/comments`,
      {
        text,
        supply_id: supplyId,
      }
    );
    return unwrapResponse<unknown>(response.data);
  }

  async updateComment(commentId: number, text: string) {
    const response = await api.put(`/api/v1/fleet/comments/${commentId}`, {
      text,
    });
    return unwrapResponse<unknown>(response.data);
  }

  async deleteComment(commentId: number) {
    await api.delete(`/api/v1/fleet/comments/${commentId}`);
  }
}

export const supplyService = new SupplyService();
