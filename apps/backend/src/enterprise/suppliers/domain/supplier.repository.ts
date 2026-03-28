import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type {
  AccountType,
  PersonType,
  Supplier,
  SupplierCategory,
  SupplierStats,
  SupplierStatus,
  SupplierTransaction,
} from './supplier.entity'

export interface CreateSupplierInput {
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
  /** @deprecated Temporary alias for compatibility during migration. */
  tipoPessoa?: PersonType | null
  /** @deprecated Temporary alias for compatibility during migration. */
  razaoSocial?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  nomeFantasia?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  documento?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  inscricaoEstadual?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  inscricaoMunicipal?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  endereco?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  numero?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  complemento?: string | null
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
  celular?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  contatoResponsavel?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  banco?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  agencia?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  conta?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  tipoConta?: AccountType | null
  /** @deprecated Temporary alias for compatibility during migration. */
  pix?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  categoria?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  observacoes?: string | null
}

export interface UpdateSupplierInput {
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
  /** @deprecated Temporary alias for compatibility during migration. */
  tipoPessoa?: PersonType | null
  /** @deprecated Temporary alias for compatibility during migration. */
  razaoSocial?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  nomeFantasia?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  documento?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  inscricaoEstadual?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  inscricaoMunicipal?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  endereco?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  numero?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  complemento?: string | null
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
  celular?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  contatoResponsavel?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  banco?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  agencia?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  conta?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  tipoConta?: AccountType | null
  /** @deprecated Temporary alias for compatibility during migration. */
  pix?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  categoria?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  observacoes?: string | null
}

export interface ListSuppliersOptions {
  limit?: number
  offset?: number
  /** Search in companyName, tradeName, document. */
  search?: string
  status?: SupplierStatus
  category?: string
  /** @deprecated Temporary alias for compatibility during migration. */
  categoria?: string
}

export interface SupplierRepository {
  findById(id: number): Promise<Supplier | null>
  findByDocument(document: string): Promise<Supplier | null>
  findAll(options?: ListSuppliersOptions): Promise<Supplier[]>
  count(options?: Omit<ListSuppliersOptions, 'limit' | 'offset'>): Promise<number>
  create(input: CreateSupplierInput): Promise<Supplier>
  update(id: number, input: UpdateSupplierInput): Promise<Supplier | null>
  delete(id: number): Promise<boolean>
  softDelete(id: number): Promise<boolean>
  toggleActive(id: number): Promise<Supplier | null>

  getStats(id: number): Promise<SupplierStats | null>
  getCategories(): Promise<SupplierCategory[]>
  getTransactions(id: number): Promise<SupplierTransaction[]>

  txFindById(ctx: TransactionContext, id: number): Promise<Supplier | null>
  txFindByDocument(ctx: TransactionContext, document: string): Promise<Supplier | null>
  txCreate(ctx: TransactionContext, input: CreateSupplierInput): Promise<Supplier>
  txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdateSupplierInput
  ): Promise<Supplier | null>
}
