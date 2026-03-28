import type {
  Supplier,
  SupplierCategory,
  SupplierStats,
  SupplierTransaction,
} from '@/enterprise/suppliers/domain/supplier.entity'
import type { SupplierAttachment } from '@/enterprise/suppliers/domain/supplier-attachment.entity'

let supplierCounter = 0
let attachmentCounter = 0
let transactionCounter = 0

/**
 * Helper to get override value or default, preserving explicit null values.
 */
function getOrDefault<T, K extends keyof T>(
  overrides: Partial<T>,
  key: K,
  defaultValue: T[K]
): T[K] {
  return key in overrides ? (overrides[key] as T[K]) : defaultValue
}

export function resetSupplierFactory(): void {
  supplierCounter = 0
  attachmentCounter = 0
  transactionCounter = 0
}

export function createSupplier(overrides: Partial<Supplier> = {}): Supplier {
  supplierCounter++
  const now = new Date()
  return {
    id: getOrDefault(overrides, 'id', supplierCounter),
    personType: getOrDefault(overrides, 'personType', 'Juridica'),
    companyName: getOrDefault(overrides, 'companyName', `Supplier Company ${supplierCounter}`),
    tradeName: getOrDefault(overrides, 'tradeName', `Trade Name ${supplierCounter}`),
    document: getOrDefault(overrides, 'document', '11222333000181'),
    stateRegistration: getOrDefault(overrides, 'stateRegistration', '123456789'),
    municipalRegistration: getOrDefault(overrides, 'municipalRegistration', null),
    address: getOrDefault(overrides, 'address', 'Rua B'),
    addressNumber: getOrDefault(overrides, 'addressNumber', '200'),
    addressComplement: getOrDefault(overrides, 'addressComplement', null),
    neighborhood: getOrDefault(overrides, 'neighborhood', 'Centro'),
    city: getOrDefault(overrides, 'city', 'Rio de Janeiro'),
    state: getOrDefault(overrides, 'state', 'RJ'),
    postalCode: getOrDefault(overrides, 'postalCode', '20000-000'),
    email: getOrDefault(overrides, 'email', `supplier${supplierCounter}@test.com`),
    phoneNumber: getOrDefault(overrides, 'phoneNumber', '(21) 99999-0000'),
    mobileNumber: getOrDefault(overrides, 'mobileNumber', null),
    responsibleContact: getOrDefault(overrides, 'responsibleContact', null),
    bankName: getOrDefault(overrides, 'bankName', 'Banco do Brasil'),
    bankBranch: getOrDefault(overrides, 'bankBranch', '1234'),
    bankAccount: getOrDefault(overrides, 'bankAccount', '56789-0'),
    accountType: getOrDefault(overrides, 'accountType', 'Corrente'),
    pixKey: getOrDefault(overrides, 'pixKey', null),
    category: getOrDefault(overrides, 'category', 'Transporte'),
    notes: getOrDefault(overrides, 'notes', null),
    status: getOrDefault(overrides, 'status', 'Ativo'),
    createdAt: getOrDefault(overrides, 'createdAt', now),
    updatedAt: getOrDefault(overrides, 'updatedAt', now),
  }
}

export function createSuppliers(count: number, overrides: Partial<Supplier> = {}): Supplier[] {
  return Array.from({ length: count }, () => createSupplier(overrides))
}

export function createSupplierAttachment(
  overrides: Partial<SupplierAttachment> = {}
): SupplierAttachment {
  attachmentCounter++
  const now = new Date()
  return {
    id: getOrDefault(overrides, 'id', attachmentCounter),
    supplierId: getOrDefault(overrides, 'supplierId', 1),
    filename: getOrDefault(overrides, 'filename', `attachment-${attachmentCounter}.pdf`),
    originalFilename: getOrDefault(
      overrides,
      'originalFilename',
      `document-${attachmentCounter}.pdf`
    ),
    filePath: getOrDefault(
      overrides,
      'filePath',
      `/uploads/suppliers/attachment-${attachmentCounter}.pdf`
    ),
    fileSize: getOrDefault(overrides, 'fileSize', 1024),
    contentType: getOrDefault(overrides, 'contentType', 'application/pdf'),
    uploadedAt: getOrDefault(overrides, 'uploadedAt', now),
  }
}

export function createSupplierStats(overrides: Partial<SupplierStats> = {}): SupplierStats {
  return {
    supplierId: overrides.supplierId ?? 1,
    totalContracts: overrides.totalContracts ?? 3,
    activeContracts: overrides.activeContracts ?? 2,
    totalAccounts: overrides.totalAccounts ?? 10,
    pendingAccounts: overrides.pendingAccounts ?? 3,
    paidAccounts: overrides.paidAccounts ?? 7,
    totalValue: overrides.totalValue ?? 50000,
    paidValue: overrides.paidValue ?? 35000,
  }
}

export function createSupplierCategory(
  overrides: Partial<SupplierCategory> = {}
): SupplierCategory {
  return {
    name: overrides.name ?? 'Transporte',
    count: overrides.count ?? 5,
  }
}

export function createSupplierTransaction(
  overrides: Partial<SupplierTransaction> = {}
): SupplierTransaction {
  transactionCounter++
  const now = new Date()
  return {
    id: overrides.id ?? transactionCounter,
    transactionType: overrides.transactionType ?? 'Saida',
    responsible: overrides.responsible ?? `Supplier Company ${transactionCounter}`,
    value: overrides.value ?? '1000.00',
    dueDate: overrides.dueDate ?? now,
    status: overrides.status ?? 'Pendente',
    paymentDate: overrides.paymentDate ?? null,
    description: overrides.description ?? null,
    createdAt: overrides.createdAt ?? now,
  }
}
