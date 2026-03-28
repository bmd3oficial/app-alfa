import axios from "axios";
import Constants from "expo-constants";

import { Measurement } from "../types/measurement";
import { getValidToken } from "../utils/authUtils";
import { logger } from "../utils/logger";

const API_URL =
  Constants.expoConfig?.extra?.API_URL ??
  "https://alfa-dashboard-alfa-backend.uaoswc.easypanel.host";

export const MeasurementService = async (driver_id: number) => {
  try {
    const token = await getValidToken();

    const response = await axios.get<Measurement[]>(
      `${API_URL}/medicoes/por-motorista/${driver_id}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      logger.error(
        "Erro na requisição:",
        error.response?.data || error.message
      );

      throw new Error(
        error.response?.data?.detail || "Falha ao obter as medições"
      );
    } else {
      logger.error("Erro inesperado:", error);
      throw new Error("Erro inesperado ao realizar o get nas medições.");
    }
  }
};

export const updateMeasurement = async (
  measurementId: string | number,
  tipoMedicao: string,
  observations: string | null,
  images: (string | null)[]
) => {
  try {
    const token = await getValidToken();

    const formData = new FormData();

    formData.append("tipoMedicao", tipoMedicao);
    formData.append("status", "Pendente");

    if (observations) {
      formData.append("observations", observations);
    }

    images.forEach((uri, idx) => {
      if (uri) {
        const filename = uri.split("/").pop()!;
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : "image/jpeg";

        formData.append("attachments", {
          uri: uri,
          name: filename,
          type,
        } as any);
      }
    });

    const url = `${API_URL}/medicoes/editar/${measurementId}`;

    // Criar AbortController para timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s para upload

    const response = await fetch(url, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const text = await response.text();
    logger.log("Resposta:", response.status, text);

    if (!response.ok) {
      let errorMessage = `Erro ${response.status}`;
      try {
        const errorData = JSON.parse(text);
        errorMessage = errorData.detail || errorMessage;
      } catch {
        errorMessage = `${errorMessage}: ${text}`;
      }
      throw new Error(errorMessage);
    }

    try {
      return JSON.parse(text);
    } catch {
      return { message: "Medição atualizada com sucesso" };
    }
  } catch (error: any) {
    logger.error("❌ Erro no fetch:", error);

    if (error.name === 'AbortError') {
      throw new Error("Upload demorou muito. Verifique sua conexão.");
    }

    throw error;
  }
};
