import axios from "axios";
import Constants from "expo-constants";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { useAuthStore } from "../store/authStore";
import { logger } from "./logger";

const API_URL =
  Constants.expoConfig?.extra?.API_URL ??
  "https://alfa-dashboard-alfa-backend.uaoswc.easypanel.host";

export const isTokenExpired = (token: string): boolean => {
  try {
    // Validar formato JWT (3 partes separadas por ponto)
    const parts = token.split(".");
    if (parts.length !== 3) {
      logger.warn("Token inválido: formato incorreto");
      return true;
    }

    const payload = JSON.parse(atob(parts[1]));

    if (!payload.exp) {
      logger.warn("Token inválido: sem campo exp");
      return true;
    }

    const now = Math.floor(Date.now() / 1000);
    return payload.exp < now;
  } catch (e) {
    logger.warn("Erro ao validar token:", e);
    return true;
  }
};

export const getValidToken = async (): Promise<string> => {
  const { token, email, password, logout } = useAuthStore.getState();
  if (!token) throw new Error("Usuário não está autenticado");
  if (!email || !password)
    throw new Error("Não há credenciais para renovar o token");

  if (isTokenExpired(token)) {
    // console.log("Token expirou, tentando renovar via login...");

    try {
      const response = await axios.post<{
        access_token: string;
        userData: any;
      }>(
        `${API_URL}/login/driver-token`,
        new URLSearchParams({
          username: email,
          password: password,
        }),
        {
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
        }
      );

      const newToken = response.data.access_token;

      useAuthStore.setState({ token: newToken });
      await AsyncStorage.setItem("@auth:token", newToken);

      return newToken;
    } catch (error) {
      await logout();
      throw new Error("Sessão expirada, faça login novamente");
    }
  }

  return token;
};
