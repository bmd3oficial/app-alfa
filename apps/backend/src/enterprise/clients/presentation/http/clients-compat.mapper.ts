import type { CreateClientInput } from '../../application/use-cases/create-client.use-case'
import type { UpdateClientInput } from '../../application/use-cases/update-client.use-case'
import type { Client, ClientStatus } from '../../domain/client.entity'

export type LegacyCreateClientPayload = {
  razao_social?: string | null
  cnpj?: string | null
  inscricao_estadual?: string | null
  endereco?: string | null
  numero?: string | null
  bairro?: string | null
  cidade?: string | null
  estado?: string | null
  cep?: string | null
  email?: string | null
  telefone?: string | null
  observacoes?: string | null
  status?: ClientStatus
}

export type LegacyUpdateClientPayload = Partial<LegacyCreateClientPayload>

type InternalCreateClientInput = {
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
}

type InternalUpdateClientInput = Partial<InternalCreateClientInput>

export type LegacyClientPayload = {
  id: number
  razao_social: string | null
  cnpj: string | null
  inscricao_estadual: string | null
  endereco: string | null
  numero: string | null
  bairro: string | null
  cidade: string | null
  estado: string | null
  cep: string | null
  email: string | null
  telefone: string | null
  observacoes: string | null
  status: ClientStatus
  created_at: Date
  updated_at: Date
}

export function toInternalCreateClientInput(
  payload: LegacyCreateClientPayload
): InternalCreateClientInput {
  return {
    companyName: payload.razao_social,
    taxId: payload.cnpj,
    stateRegistration: payload.inscricao_estadual,
    address: payload.endereco,
    addressNumber: payload.numero,
    neighborhood: payload.bairro,
    city: payload.cidade,
    state: payload.estado,
    postalCode: payload.cep,
    email: payload.email,
    phoneNumber: payload.telefone,
    notes: payload.observacoes,
    status: payload.status,
  }
}

export function toInternalUpdateClientInput(
  payload: LegacyUpdateClientPayload
): InternalUpdateClientInput {
  return {
    companyName: payload.razao_social,
    taxId: payload.cnpj,
    stateRegistration: payload.inscricao_estadual,
    address: payload.endereco,
    addressNumber: payload.numero,
    neighborhood: payload.bairro,
    city: payload.cidade,
    state: payload.estado,
    postalCode: payload.cep,
    email: payload.email,
    phoneNumber: payload.telefone,
    notes: payload.observacoes,
    status: payload.status,
  }
}

export function toCreateClientUseCaseInput(input: InternalCreateClientInput): CreateClientInput {
  return {
    companyName: input.companyName,
    taxId: input.taxId,
    stateRegistration: input.stateRegistration,
    address: input.address,
    addressNumber: input.addressNumber,
    neighborhood: input.neighborhood,
    city: input.city,
    state: input.state,
    postalCode: input.postalCode,
    email: input.email,
    phoneNumber: input.phoneNumber,
    notes: input.notes,
    status: input.status,
  }
}

export function toUpdateClientUseCaseData(
  input: InternalUpdateClientInput
): UpdateClientInput['data'] {
  return {
    companyName: input.companyName,
    taxId: input.taxId,
    stateRegistration: input.stateRegistration,
    address: input.address,
    addressNumber: input.addressNumber,
    neighborhood: input.neighborhood,
    city: input.city,
    state: input.state,
    postalCode: input.postalCode,
    email: input.email,
    phoneNumber: input.phoneNumber,
    notes: input.notes,
    status: input.status,
  }
}

export function toLegacyClientPayload(client: Client): LegacyClientPayload {
  return {
    id: client.id,
    razao_social: client.companyName,
    cnpj: client.taxId,
    inscricao_estadual: client.stateRegistration,
    endereco: client.address,
    numero: client.addressNumber,
    bairro: client.neighborhood,
    cidade: client.city,
    estado: client.state,
    cep: client.postalCode,
    email: client.email,
    telefone: client.phoneNumber,
    observacoes: client.notes,
    status: client.status,
    created_at: client.createdAt,
    updated_at: client.updatedAt,
  }
}
