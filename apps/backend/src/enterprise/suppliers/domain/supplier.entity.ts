export type SupplierStatus = 'Ativo' | 'Inativo'
export type PersonType = 'Juridica' | 'Fisica'
export type AccountType = 'Corrente' | 'Poupanca'
export type TipoPessoa = PersonType
export type TipoConta = AccountType

export interface Supplier {
  id: number
  personType: PersonType | null
  companyName: string | null
  tradeName: string | null
  /** CPF or CNPJ. */
  document: string | null
  stateRegistration: string | null
  municipalRegistration: string | null
  address: string | null
  addressNumber: string | null
  addressComplement: string | null
  neighborhood: string | null
  city: string | null
  state: string | null
  postalCode: string | null
  email: string | null
  phoneNumber: string | null
  mobileNumber: string | null
  responsibleContact: string | null
  bankName: string | null
  bankBranch: string | null
  bankAccount: string | null
  accountType: AccountType | null
  pixKey: string | null
  category: string | null
  notes: string | null
  status: SupplierStatus
  createdAt: Date
  updatedAt: Date
}

export interface SupplierStats {
  supplierId: number
  totalContracts: number
  activeContracts: number
  totalAccounts: number
  pendingAccounts: number
  paidAccounts: number
  totalValue: number
  paidValue: number
}

export interface SupplierCategory {
  name: string
  count: number
}

export interface SupplierTransaction {
  id: number
  transactionType: string
  responsible: string
  value: string
  dueDate: Date
  status: string
  paymentDate: Date | null
  description: string | null
  createdAt: Date
}
