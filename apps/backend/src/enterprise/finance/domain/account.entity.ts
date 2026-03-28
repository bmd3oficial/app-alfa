export type AccountType = 'pagar' | 'receber'
export type AccountStatus = 'Pendente' | 'Pago' | 'Vencido' | 'Cancelado'

export interface Account {
  id: number
  transactionType: string
  responsible: string
  value: string
  dueDate: Date
  provider: string
  accountType: AccountType
  status: AccountStatus
  paymentDate: Date | null
  paymentAccount: string | null
  interest: string | null
  fine: string | null
  discount: string | null
  amountPaid: string | null
  description: string | null
  paymentMethod: string | null
  referenceNumber: string | null
  category: string | null
  costCenter: string | null
  installments: string | null
  userId: string
  createdAt: Date
  updatedAt: Date
  paidAt: Date | null
}

export interface AccountAttachment {
  id: number
  accountId: number
  filename: string
  originalFilename: string
  filePath: string
  fileSize: number | null
  contentType: string | null
  uploadedAt: Date
}

export interface AccountCategory {
  id: number
  name: string
  description: string | null
  isActive: boolean
  color: string | null
  createdAt: Date
  updatedAt: Date
}

export interface CostCenter {
  id: number
  code: string
  name: string
  description: string | null
  isActive: boolean
  budget: string | null
  manager: string | null
  createdAt: Date
  updatedAt: Date
}

export interface PaymentMethod {
  id: number
  name: string
  description: string | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface BankAccount {
  id: number
  bankName: string
  bankImage: string | null
  accountNumber: string
  agency: string
  accountType: string
  description: string | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface FinancialSummaryItem {
  count: number
  total: string
}

export interface FinancialSummary {
  pending: FinancialSummaryItem
  overdue: FinancialSummaryItem
  dueToday: FinancialSummaryItem
  paid?: FinancialSummaryItem
  received?: FinancialSummaryItem
  vehicles?: FinancialSummaryItem
}
