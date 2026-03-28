export interface User {
  id: number;
  email: string;
  name: string;
  nome?: string;
  role: string;
  status: string;
  created_at: string;

  cpf?: string;
  telefone?: string;
  cnh?: string;
  numcnh?: string;
  vencimento_cnh?: string;
}

export interface AuthResponse {
  token: string;
  userData: User;
}
