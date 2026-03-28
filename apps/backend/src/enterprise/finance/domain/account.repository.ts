import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type {
  Account,
  AccountAttachment,
  AccountCategory,
  AccountStatus,
  AccountType,
  BankAccount,
  CostCenter,
  PaymentMethod,
} from './account.entity'

// --- Input types ---

export interface CreateAccountInput {
  transactionType: string
  responsible: string
  value: string
  dueDate: Date
  provider: string
  accountType: AccountType
  status?: AccountStatus
  paymentDate?: Date | null
  paymentAccount?: string | null
  interest?: string | null
  fine?: string | null
  discount?: string | null
  amountPaid?: string | null
  description?: string | null
  paymentMethod?: string | null
  referenceNumber?: string | null
  category?: string | null
  costCenter?: string | null
  installments?: string | null
  userId: string
}

export interface UpdateAccountInput {
  transactionType?: string
  responsible?: string
  value?: string
  dueDate?: Date
  provider?: string
  accountType?: AccountType
  status?: AccountStatus
  paymentDate?: Date | null
  paymentAccount?: string | null
  interest?: string | null
  fine?: string | null
  discount?: string | null
  amountPaid?: string | null
  description?: string | null
  paymentMethod?: string | null
  referenceNumber?: string | null
  category?: string | null
  costCenter?: string | null
  installments?: string | null
}

export interface ListAccountsFilters {
  accountType?: AccountType
  status?: AccountStatus
  search?: string
  provider?: string
  paymentMethod?: string
  costCenter?: string
  startDate?: string
  endDate?: string
  skip?: number
  limit?: number
}

export interface CreateAttachmentInput {
  accountId: number
  filename: string
  originalFilename: string
  filePath: string
  fileSize: number | null
  contentType: string | null
}

export interface CreateCategoryInput {
  name: string
  description?: string | null
  isActive?: boolean
  color?: string | null
}

export interface UpdateCategoryInput {
  name?: string
  description?: string | null
  isActive?: boolean
  color?: string | null
}

export interface CreateCostCenterInput {
  code: string
  name: string
  description?: string | null
  isActive?: boolean
  budget?: string | null
  manager?: string | null
}

export interface UpdateCostCenterInput {
  code?: string
  name?: string
  description?: string | null
  isActive?: boolean
  budget?: string | null
  manager?: string | null
}

export interface CreatePaymentMethodInput {
  name: string
  description?: string | null
  isActive?: boolean
}

export interface UpdatePaymentMethodInput {
  name?: string
  description?: string | null
  isActive?: boolean
}

export interface CreateBankAccountInput {
  bankName: string
  bankImage?: string | null
  accountNumber: string
  agency: string
  accountType: string
  description?: string | null
  isActive?: boolean
}

export interface UpdateBankAccountInput {
  bankName?: string
  bankImage?: string | null
  accountNumber?: string
  agency?: string
  accountType?: string
  description?: string | null
  isActive?: boolean
}

// --- Repository port ---

export interface AccountRepository {
  // Accounts
  findById(id: number): Promise<Account | null>
  findAll(filters: ListAccountsFilters): Promise<Account[]>
  findOverdue(accountType?: AccountType): Promise<Account[]>
  findByStatus(status: AccountStatus, accountType?: AccountType): Promise<Account[]>
  create(input: CreateAccountInput): Promise<Account>
  update(id: number, input: UpdateAccountInput): Promise<Account | null>
  delete(id: number): Promise<boolean>
  markAsPaid(id: number): Promise<Account | null>
  bulkMarkAsPaid(ids: number[]): Promise<number>
  bulkDelete(ids: number[]): Promise<number>

  txFindById(ctx: TransactionContext, id: number): Promise<Account | null>
  txCreate(ctx: TransactionContext, input: CreateAccountInput): Promise<Account>
  txUpdate(ctx: TransactionContext, id: number, input: UpdateAccountInput): Promise<Account | null>
  txDelete(ctx: TransactionContext, id: number): Promise<boolean>
  txMarkAsPaid(ctx: TransactionContext, id: number): Promise<Account | null>

  // Attachments
  findAttachmentById(id: number): Promise<AccountAttachment | null>
  findAttachmentsByAccountId(accountId: number): Promise<AccountAttachment[]>
  createAttachment(input: CreateAttachmentInput): Promise<AccountAttachment>
  deleteAttachment(id: number): Promise<boolean>
}

export interface CategoryRepository {
  findById(id: number): Promise<AccountCategory | null>
  findAll(options?: {
    activeOnly?: boolean
    skip?: number
    limit?: number
  }): Promise<AccountCategory[]>
  create(input: CreateCategoryInput): Promise<AccountCategory>
  update(id: number, input: UpdateCategoryInput): Promise<AccountCategory | null>
  delete(id: number): Promise<boolean>
}

export interface CostCenterRepository {
  findById(id: number): Promise<CostCenter | null>
  findByCode(code: string): Promise<CostCenter | null>
  findAll(options?: { activeOnly?: boolean; skip?: number; limit?: number }): Promise<CostCenter[]>
  create(input: CreateCostCenterInput): Promise<CostCenter>
  update(id: number, input: UpdateCostCenterInput): Promise<CostCenter | null>
  delete(id: number): Promise<boolean>
}

export interface PaymentMethodRepository {
  findById(id: number): Promise<PaymentMethod | null>
  findAll(options?: {
    activeOnly?: boolean
    skip?: number
    limit?: number
  }): Promise<PaymentMethod[]>
  create(input: CreatePaymentMethodInput): Promise<PaymentMethod>
  update(id: number, input: UpdatePaymentMethodInput): Promise<PaymentMethod | null>
  delete(id: number): Promise<boolean>
}

export interface BankAccountRepository {
  findById(id: number): Promise<BankAccount | null>
  findAll(options?: {
    activeOnly?: boolean
    search?: string
    skip?: number
    limit?: number
  }): Promise<BankAccount[]>
  create(input: CreateBankAccountInput): Promise<BankAccount>
  update(id: number, input: UpdateBankAccountInput): Promise<BankAccount | null>
  delete(id: number): Promise<boolean>
}
