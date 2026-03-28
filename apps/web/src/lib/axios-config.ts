import axios from "axios";

// Centralized axios configuration for Bun/ElysiaJS backend (BetterAuth session cookies)
export const createAxiosInstance = (baseURL?: string) => {
  const getBaseURL = () => {
    const envURL = process.env.NEXT_PUBLIC_BACKEND_URL;
    const fallbackURL = "http://localhost:4000";

    if (!envURL) {
      console.warn("NEXT_PUBLIC_BACKEND_URL not set, using fallback:", fallbackURL);
      return fallbackURL;
    }

    if (envURL.startsWith("http://") || envURL.startsWith("https://")) {
      return envURL;
    }

    console.warn("Invalid API URL format:", envURL, "using fallback");
    return fallbackURL;
  };

  const finalBaseURL = baseURL || getBaseURL();

  const instance = axios.create({
    baseURL: finalBaseURL,
    withCredentials: true, // Send session cookies automatically (BetterAuth)
  });

  // Request interceptor - no JWT token logic needed, cookies are sent automatically
  instance.interceptors.request.use((config) => {
    if (typeof window !== "undefined") {
      if (
        config.url &&
        (config.url.includes("ocorrencias") ||
          config.url.includes("measurements") ||
          config.url.includes("users"))
      ) {
        console.log(
          "API Request:",
          config.method?.toUpperCase(),
          (config.baseURL || "") + (config.url || "")
        );
      }
    }
    return config;
  });

  // Response interceptor with error handling for new backend error format
  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      let errorMessage = "Erro desconhecido na requisição";

      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;

        // New backend format: { success: false, error: "msg", code: "CODE" }
        if (data?.error) {
          errorMessage = data.error;
        } else if (data?.detail) {
          // Legacy fallback
          errorMessage = typeof data.detail === 'string'
            ? data.detail
            : JSON.stringify(data.detail);
        } else if (data?.message) {
          errorMessage = data.message;
        } else if (typeof data === 'string') {
          errorMessage = data;
        }

        // Handle 401 Unauthorized - redirect to login (cookie expired)
        if (status === 401) {
          if (typeof window !== "undefined") {
            if (!window.location.pathname.includes("/login") && window.location.pathname !== "/") {
              window.location.href = "/";
            }
          }
          errorMessage = "Sessão expirada. Por favor, faça login novamente.";
        }

        switch (status) {
          case 400:
            errorMessage = `Requisição inválida: ${errorMessage}`;
            break;
          case 403:
            errorMessage = "Acesso negado. Você não tem permissão para esta ação.";
            break;
          case 404:
            errorMessage = `Recurso não encontrado: ${error.config?.url}`;
            break;
          case 422:
            errorMessage = `Erro de validação: ${errorMessage}`;
            break;
          case 500:
            errorMessage = "Erro interno do servidor. Tente novamente mais tarde.";
            break;
        }
      } else if (error.request) {
        errorMessage = "Servidor não respondeu. Verifique sua conexão.";
      } else {
        errorMessage = error.message || errorMessage;
      }

      console.error("API Error:", {
        url: error.config?.url,
        method: error.config?.method,
        status: error.response?.status,
        message: errorMessage,
      });

      error.userMessage = errorMessage;

      return Promise.reject(error);
    }
  );

  return instance;
};
