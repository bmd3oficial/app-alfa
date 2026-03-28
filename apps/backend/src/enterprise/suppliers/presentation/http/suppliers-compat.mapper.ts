import type { CreateSupplierInput } from '../../application/use-cases/create-supplier.use-case'
import type { ListSuppliersInput } from '../../application/use-cases/list-suppliers.use-case'
import type { UpdateSupplierInput } from '../../application/use-cases/update-supplier.use-case'
import type {
  AccountType,
  PersonType,
  Supplier,
  SupplierStatus,
} from '../../domain/supplier.entity'

export type LegacyCreateSupplierPayload = {
  tipo_pessoa?: PersonType | null
  razao_social?: string | null
  nome_fantasia?: string | null
  documento?: string | null
  inscricao_estadual?: string | null
  inscricao_municipal?: string | null
  endereco?: string | null
  numero?: string | null
  complemento?: string | null
  bairro?: string | null
  cidade?: string | null
  estado?: string | null
  cep?: string | null
  email?: string | null
  telefone?: string | null
  celular?: string | null
  contato_responsavel?: string | null
  banco?: string | null
  agencia?: string | null
  conta?: string | null
  tipo_conta?: AccountType | null
  pix?: string | null
  categoria?: string | null
  observacoes?: string | null
  status?: SupplierStatus
}

export type LegacyUpdateSupplierPayload = Partial<LegacyCreateSupplierPayload>

export type LegacyListSuppliersQuery = {
  limit?: number
  offset?: number
  skip?: number
  search?: string
  status?: SupplierStatus
  categoria?: string
}

type InternalCreateSupplierInput = {
  personType?: PersonType | null
  companyName?: string | null
  tradeName?: string | null
  document?: string | null
  stateRegistration?: string | null
  municipalRegistration?: string | null
  address?: string | null
  addressNumber?: string | null
  addressComplement?: string | null
  neighborhood?: string | null
  city?: string | null
  state?: string | null
  postalCode?: string | null
  email?: string | null
  phoneNumber?: string | null
  mobileNumber?: string | null
  responsibleContact?: string | null
  bankName?: string | null
  bankBranch?: string | null
  bankAccount?: string | null
  accountType?: AccountType | null
  pixKey?: string | null
  category?: string | null
  notes?: string | null
  status?: SupplierStatus
}

type InternalUpdateSupplierInput = Partial<InternalCreateSupplierInput>

type InternalListSuppliersInput = {
  limit?: number
  offset?: number
  search?: string
  status?: SupplierStatus
  category?: string
}

export type LegacySupplierPayload = {
  id: number
  tipo_pessoa: PersonType | null
  razao_social: string | null
  nome_fantasia: string | null
  documento: string | null
  inscricao_estadual: string | null
  inscricao_municipal: string | null
  endereco: string | null
  numero: string | null
  complemento: string | null
  bairro: string | null
  cidade: string | null
  estado: string | null
  cep: string | null
  email: string | null
  telefone: string | null
  celular: string | null
  contato_responsavel: string | null
  banco: string | null
  agencia: string | null
  conta: string | null
  tipo_conta: AccountType | null
  pix: string | null
  categoria: string | null
  observacoes: string | null
  status: SupplierStatus
  created_at: Date
  updated_at: Date
}

export function toInternalCreateSupplierInput(
  payload: LegacyCreateSupplierPayload
): InternalCreateSupplierInput {
  return {
    personType: payload.tipo_pessoa,
    companyName: payload.razao_social,
    tradeName: payload.nome_fantasia,
    document: payload.documento,
    stateRegistration: payload.inscricao_estadual,
    municipalRegistration: payload.inscricao_municipal,
    address: payload.endereco,
    addressNumber: payload.numero,
    addressComplement: payload.complemento,
    neighborhood: payload.bairro,
    city: payload.cidade,
    state: payload.estado,
    postalCode: payload.cep,
    email: payload.email,
    phoneNumber: payload.telefone,
    mobileNumber: payload.celular,
    responsibleContact: payload.contato_responsavel,
    bankName: payload.banco,
    bankBranch: payload.agencia,
    bankAccount: payload.conta,
    accountType: payload.tipo_conta,
    pixKey: payload.pix,
    category: payload.categoria,
    notes: payload.observacoes,
    status: payload.status,
  }
}

export function toInternalUpdateSupplierInput(
  payload: LegacyUpdateSupplierPayload
): InternalUpdateSupplierInput {
  return {
    personType: payload.tipo_pessoa,
    companyName: payload.razao_social,
    tradeName: payload.nome_fantasia,
    document: payload.documento,
    stateRegistration: payload.inscricao_estadual,
    municipalRegistration: payload.inscricao_municipal,
    address: payload.endereco,
    addressNumber: payload.numero,
    addressComplement: payload.complemento,
    neighborhood: payload.bairro,
    city: payload.cidade,
    state: payload.estado,
    postalCode: payload.cep,
    email: payload.email,
    phoneNumber: payload.telefone,
    mobileNumber: payload.celular,
    responsibleContact: payload.contato_responsavel,
    bankName: payload.banco,
    bankBranch: payload.agencia,
    bankAccount: payload.conta,
    accountType: payload.tipo_conta,
    pixKey: payload.pix,
    category: payload.categoria,
    notes: payload.observacoes,
    status: payload.status,
  }
}

export function toInternalListSuppliersInput(
  query: LegacyListSuppliersQuery
): InternalListSuppliersInput {
  return {
    limit: query.limit,
    offset: query.offset ?? query.skip ?? 0,
    search: query.search,
    status: query.status,
    category: query.categoria,
  }
}

export function toCreateSupplierUseCaseInput(
  input: InternalCreateSupplierInput
): CreateSupplierInput {
  return {
    personType: input.personType,
    companyName: input.companyName,
    tradeName: input.tradeName,
    document: input.document,
    stateRegistration: input.stateRegistration,
    municipalRegistration: input.municipalRegistration,
    address: input.address,
    addressNumber: input.addressNumber,
    addressComplement: input.addressComplement,
    neighborhood: input.neighborhood,
    city: input.city,
    state: input.state,
    postalCode: input.postalCode,
    email: input.email,
    phoneNumber: input.phoneNumber,
    mobileNumber: input.mobileNumber,
    responsibleContact: input.responsibleContact,
    bankName: input.bankName,
    bankBranch: input.bankBranch,
    bankAccount: input.bankAccount,
    accountType: input.accountType,
    pixKey: input.pixKey,
    category: input.category,
    notes: input.notes,
    status: input.status,
  }
}

export function toUpdateSupplierUseCaseData(
  input: InternalUpdateSupplierInput
): UpdateSupplierInput['data'] {
  return {
    personType: input.personType,
    companyName: input.companyName,
    tradeName: input.tradeName,
    document: input.document,
    stateRegistration: input.stateRegistration,
    municipalRegistration: input.municipalRegistration,
    address: input.address,
    addressNumber: input.addressNumber,
    addressComplement: input.addressComplement,
    neighborhood: input.neighborhood,
    city: input.city,
    state: input.state,
    postalCode: input.postalCode,
    email: input.email,
    phoneNumber: input.phoneNumber,
    mobileNumber: input.mobileNumber,
    responsibleContact: input.responsibleContact,
    bankName: input.bankName,
    bankBranch: input.bankBranch,
    bankAccount: input.bankAccount,
    accountType: input.accountType,
    pixKey: input.pixKey,
    category: input.category,
    notes: input.notes,
    status: input.status,
  }
}

export function toListSuppliersUseCaseInput(input: InternalListSuppliersInput): ListSuppliersInput {
  return {
    limit: input.limit,
    offset: input.offset,
    search: input.search,
    status: input.status,
    category: input.category,
  }
}

export function toLegacySupplierPayload(supplier: Supplier): LegacySupplierPayload {
  return {
    id: supplier.id,
    tipo_pessoa: supplier.personType,
    razao_social: supplier.companyName,
    nome_fantasia: supplier.tradeName,
    documento: supplier.document,
    inscricao_estadual: supplier.stateRegistration,
    inscricao_municipal: supplier.municipalRegistration,
    endereco: supplier.address,
    numero: supplier.addressNumber,
    complemento: supplier.addressComplement,
    bairro: supplier.neighborhood,
    cidade: supplier.city,
    estado: supplier.state,
    cep: supplier.postalCode,
    email: supplier.email,
    telefone: supplier.phoneNumber,
    celular: supplier.mobileNumber,
    contato_responsavel: supplier.responsibleContact,
    banco: supplier.bankName,
    agencia: supplier.bankBranch,
    conta: supplier.bankAccount,
    tipo_conta: supplier.accountType,
    pix: supplier.pixKey,
    categoria: supplier.category,
    observacoes: supplier.notes,
    status: supplier.status,
    created_at: supplier.createdAt,
    updated_at: supplier.updatedAt,
  }
}
