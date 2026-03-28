import axios from "axios";
import Constants from "expo-constants";

import { AuthResponse, User } from "../types/auth";
import { logger } from "../utils/logger";

const API_URL =
  Constants.expoConfig?.extra?.API_URL ??
  "https://alfa-dashboard-alfa-backend.uaoswc.easypanel.host";

// Configurar timeout global do axios
const apiClient = axios.create({
  timeout: 30000, // 30 segundos
});

export const loginService = async (
  email: string,
  password: string
): Promise<AuthResponse> => {
  try {
    logger.log("=== DEBUG LOGIN ===");
    logger.log("API_URL:", API_URL);
    logger.log("Email:", email);
    logger.log("Tentando login em:", `${API_URL}/login/driver-token`);

    const tokenResponse = await apiClient.post<{ access_token: string }>(
      `${API_URL}/login/driver-token`,
      new URLSearchParams({
        username: email,
        password: password,
      }),
      {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      }
    );

    logger.log("Token obtido com sucesso");

    const token = tokenResponse.data.access_token;

    const userResponse = await apiClient.get<User>(`${API_URL}/drivers/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    logger.log("User data:", userResponse.data);

    return { token, userData: userResponse.data };
  } catch (error) {
    logger.error("=== ERRO NO LOGIN ===");
    logger.error("Error completo:", error);

    if (axios.isAxiosError(error)) {
      logger.error("Status:", error.response?.status);
      logger.error("Response data:", error.response?.data);
      logger.error("Response headers:", error.response?.headers);
      logger.error("Request URL:", error.config?.url);

      if (error.code === 'ECONNABORTED') {
        throw new Error("Tempo de conexão esgotado. Verifique sua internet.");
      }

      if (error.response?.status === 401) {
        throw new Error("Email ou senha incorretos");
      }

      throw new Error(
        error.response?.data?.detail || "Falha ao realizar login"
      );
    } else {
      logger.error("Erro inesperado (não Axios):", error);
      throw new Error("Erro inesperado ao realizar login.");
    }
  }
};

export const refreshUserService = async (token: string): Promise<User> => {
  const userResponse = await apiClient.get<User>(`${API_URL}/drivers/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  return userResponse.data;
};
