import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { loginService, refreshUserService } from "../services/authService";
import { User } from "../types/auth";
import Toast from "react-native-toast-message";
import { logger } from "../utils/logger";

interface AuthState {
  token: string | null;
  email: string | null;
  password: string | null;
  user: User | null;
  loading: boolean;

  loadStoredAuth: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  email: null,
  password: null,
  user: null,
  loading: false,

  loadStoredAuth: async () => {
    try {
      const [token, email, password, userJson] = await Promise.all([
        AsyncStorage.getItem("@auth:token"),
        AsyncStorage.getItem("@auth:email"),
        AsyncStorage.getItem("@auth:password"),
        AsyncStorage.getItem("@auth:user"),
      ]);

      // Parse user com try-catch interno
      let user = null;
      if (userJson) {
        try {
          user = JSON.parse(userJson);
        } catch (parseError) {
          logger.error("Erro ao fazer parse do usuário armazenado:", parseError);
          // Limpar dados corrompidos
          await AsyncStorage.removeItem("@auth:user");
          user = null;
        }
      }

      set({
        token,
        email,
        password,
        user,
      });

      if (token) {
        // Só tenta refresh se tiver token válido
        try {
          await get().refreshUser();
        } catch (refreshError) {
          logger.error("Erro ao atualizar usuário:", refreshError);
          // Não faz logout automático - deixa token expirado ser tratado na próxima requisição
        }
      }
    } catch (error) {
      logger.error("Erro ao carregar auth:", error);
      // Em caso de erro crítico, limpar tudo
      await AsyncStorage.multiRemove([
        "@auth:token",
        "@auth:email",
        "@auth:password",
        "@auth:user",
      ]);
    }
  },

  login: async (email, password) => {
    logger.log("=== AUTH STORE LOGIN ===");
    logger.log("Iniciando login na store com email:", email);

    set({ loading: true });
    try {
      logger.log("Chamando loginService...");
      const { token, userData } = await loginService(email, password);

      logger.log("Login service retornou token:", token ? "SIM" : "NÃO");
      logger.log("User data recebido:", userData);

      logger.log("Salvando no AsyncStorage...");
      await AsyncStorage.setItem("@auth:token", token);
      await AsyncStorage.setItem("@auth:email", email);
      await AsyncStorage.setItem("@auth:password", password);
      await AsyncStorage.setItem("@auth:user", JSON.stringify(userData));

      logger.log("Dados salvos no AsyncStorage com sucesso");
      set({ token, email, password, user: userData });
      logger.log("Estado atualizado com sucesso");
    } catch (error) {
      logger.error("=== ERRO NA AUTH STORE ===");
      logger.error("Error:", error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  logout: async () => {
    await AsyncStorage.multiRemove([
      "@auth:token",
      "@auth:email",
      "@auth:password",
      "@auth:user",
    ]);
    set({ token: null, email: null, password: null, user: null });
  },

  refreshUser: async () => {
    const { token, logout } = get();
    if (!token) return;

    try {
      const TIMEOUT = 30000; // Aumentar de 10s para 30s

      const fetchUser = refreshUserService(token);

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error("Timeout: refreshUser demorou demais")),
          TIMEOUT
        )
      );

      const freshUser = await Promise.race([fetchUser, timeoutPromise]);

      await AsyncStorage.setItem("@auth:user", JSON.stringify(freshUser));

      set({ user: freshUser });
    } catch (error: any) {
      logger.error("Erro ao atualizar usuário:", error);

      // Não mostrar toast se for timeout - usuário já sabe que rede está lenta
      if (!error.message?.includes("Timeout")) {
        Toast.show({
          type: "error",
          text1: "Sessão expirada",
          text2: "Faça login novamente",
        });
      }

      await logout();
    }
  },
}));
