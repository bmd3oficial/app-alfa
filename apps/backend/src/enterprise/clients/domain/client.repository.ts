import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { Client, ClientContract, ClientStats, ClientStatus } from './client.entity'

export interface CreateClientInput {
  companyName?: string | null
  taxId?: string | null
  stateRegistration?: string | null
  address?: string | null
  addressNumber?: string | null
  neighborhood?: string | null
  city?: string | null
  state?: string | null
  postalCode?: string | null
  email?: string | null
  phoneNumber?: string | null
  notes?: string | null
  status?: ClientStatus
  /** @deprecated Temporary alias for compatibility during migration. */
  razaoSocial?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  cnpj?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  inscricaoEstadual?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  endereco?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  numero?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  bairro?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  cidade?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  estado?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  cep?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  telefone?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  observacoes?: string | null
}

export interface UpdateClientInput {
  companyName?: string | null
  taxId?: string | null
  stateRegistration?: string | null
  address?: string | null
  addressNumber?: string | null
  neighborhood?: string | null
  city?: string | null
  state?: string | null
  postalCode?: string | null
  email?: string | null
  phoneNumber?: string | null
  notes?: string | null
  status?: ClientStatus
  /** @deprecated Temporary alias for compatibility during migration. */
  razaoSocial?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  cnpj?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  inscricaoEstadual?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  endereco?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  numero?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  bairro?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  cidade?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  estado?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  cep?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  telefone?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  observacoes?: string | null
}

export interface ListClientsOptions {
  limit?: number
  offset?: number
  search?: string
  status?: ClientStatus
}

export interface ClientRepository {
  findById(id: number): Promise<Client | null>
  findByTaxId(taxId: string): Promise<Client | null>
  /** @deprecated Temporary alias for compatibility during migration. */
  findByCnpj(cnpj: string): Promise<Client | null>
  findAll(options?: ListClientsOptions): Promise<Client[]>
  count(options?: Omit<ListClientsOptions, 'limit' | 'offset'>): Promise<number>
  create(input: CreateClientInput): Promise<Client>
  update(id: number, input: UpdateClientInput): Promise<Client | null>
  delete(id: number): Promise<boolean>
  softDelete(id: number): Promise<boolean>

  getStats(id: number): Promise<ClientStats | null>
  getContracts(id: number): Promise<ClientContract[]>

  txFindById(ctx: TransactionContext, id: number): Promise<Client | null>
  txFindByTaxId(ctx: TransactionContext, taxId: string): Promise<Client | null>
  /** @deprecated Temporary alias for compatibility during migration. */
  txFindByCnpj(ctx: TransactionContext, cnpj: string): Promise<Client | null>
  txCreate(ctx: TransactionContext, input: CreateClientInput): Promise<Client>
  txUpdate(ctx: TransactionContext, id: number, input: UpdateClientInput): Promise<Client | null>
  txSoftDelete(ctx: TransactionContext, id: number): Promise<boolean>
}
