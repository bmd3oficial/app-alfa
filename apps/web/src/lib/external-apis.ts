/**
 * Centralized helpers for external API calls (BrasilAPI, ViaCEP, publica.cnpj.ws).
 * Provides timeout, error handling, and fallback logic.
 */

const DEFAULT_TIMEOUT_MS = 10_000;

async function fetchWithTimeout(url: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// ----- CNPJ Lookup -----

export interface BrasilApiCnpjData {
  razao_social: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  municipio?: string;
  uf?: string;
  cep?: string;
  ddd_telefone_1?: string;
  email?: string;
}

export interface PublicaCnpjData {
  estabelecimento?: {
    razao_social?: string;
    logradouro?: string;
    numero?: string;
    complemento?: string;
    bairro?: string;
    cep?: string;
    ddd1?: string;
    telefone1?: string;
    email?: string;
    cidade?: { nome?: string };
    estado?: { sigla?: string };
  };
}

export type CnpjResult =
  | { source: 'brasilapi'; data: BrasilApiCnpjData }
  | { source: 'publica'; data: PublicaCnpjData }
  | null;

/**
 * Fetches company data by CNPJ.
 * Tries BrasilAPI first, falls back to publica.cnpj.ws.
 * Returns null on failure (never throws).
 */
export async function fetchCompanyByCNPJ(cnpj: string): Promise<CnpjResult> {
  const cleanedCnpj = cnpj.replace(/\D/g, '');

  // Try BrasilAPI first
  try {
    const response = await fetchWithTimeout(
      `https://brasilapi.com.br/api/cnpj/v1/${cleanedCnpj}`
    );
    if (response.ok) {
      const data: BrasilApiCnpjData = await response.json();
      if (data.razao_social) {
        return { source: 'brasilapi', data };
      }
    }
  } catch {
    // BrasilAPI failed, try fallback
  }

  // Fallback: publica.cnpj.ws
  try {
    const response = await fetchWithTimeout(
      `https://publica.cnpj.ws/cnpj/${cleanedCnpj}`
    );
    if (response.ok) {
      const data: PublicaCnpjData = await response.json();
      if (data.estabelecimento?.razao_social) {
        return { source: 'publica', data };
      }
    }
  } catch {
    // Both APIs failed
  }

  return null;
}

// ----- CEP Lookup -----

export interface ViaCepData {
  cep?: string;
  logradouro?: string;
  complemento?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
  erro?: boolean;
}

/**
 * Fetches address data by CEP using ViaCEP.
 * Returns null on failure (never throws).
 */
export async function fetchAddressByCEP(cep: string): Promise<ViaCepData | null> {
  const cleanedCep = cep.replace(/\D/g, '');

  try {
    const response = await fetchWithTimeout(
      `https://viacep.com.br/ws/${cleanedCep}/json/`
    );
    if (!response.ok) return null;

    const data: ViaCepData = await response.json();
    if (data.erro || !data.cep) return null;

    return data;
  } catch {
    return null;
  }
}
