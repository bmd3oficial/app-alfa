import { treaty } from "@elysiajs/eden";
import type { App } from "@alfa/api-types/backend-app";

type EdenLikeResponse<TData> = {
  data: TData | null;
  error: unknown;
  status: number;
};

function getBackendBaseURL() {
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
}

function extractErrorMessage(error: unknown): string {
  if (!error) {
    return "Erro desconhecido na requisição";
  }

  if (typeof error === "string") {
    return error;
  }

  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "object") {
    const record = error as Record<string, unknown>;

    if (typeof record.message === "string") {
      return record.message;
    }

    const value = record.value;
    if (value && typeof value === "object") {
      const valueRecord = value as Record<string, unknown>;
      if (typeof valueRecord.error === "string") {
        return valueRecord.error;
      }
      if (typeof valueRecord.message === "string") {
        return valueRecord.message;
      }
      if (typeof valueRecord.detail === "string") {
        return valueRecord.detail;
      }
      if (Array.isArray(valueRecord.detail)) {
        return valueRecord.detail
          .map((item) =>
            typeof item === "object" && item !== null && "msg" in item
              ? String((item as { msg: unknown }).msg)
              : String(item)
          )
          .join(", ");
      }
    }
  }

  return "Erro desconhecido na requisição";
}

export function unwrapEdenResponse<TData>(
  response: EdenLikeResponse<TData>,
  fallbackMessage = "Erro na requisição"
): TData {
  if (response.status === 401 && typeof window !== "undefined") {
    if (!window.location.pathname.includes("/login") && window.location.pathname !== "/") {
      window.location.href = "/";
    }
  }

  if (response.error || response.data === null) {
    const message = extractErrorMessage(response.error) || fallbackMessage;
    const error = new Error(message) as Error & {
      status?: number;
      response?: { status: number; data?: unknown };
    };
    error.status = response.status;
    error.response = { status: response.status };
    throw error;
  }

  const result = response.data;

  // Unwrap { success, data } envelope returned by backend controllers
  if (
    result &&
    typeof result === "object" &&
    !Array.isArray(result) &&
    "success" in result &&
    "data" in result
  ) {
    return (result as Record<string, unknown>).data as TData;
  }

  return result;
}

export const edenApi = treaty<App>(getBackendBaseURL(), {
  fetch: {
    credentials: "include",
  },
});
