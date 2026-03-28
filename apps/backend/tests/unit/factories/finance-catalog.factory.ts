import type {
  AccountCategory,
  BankAccount,
  CostCenter,
  PaymentMethod,
} from '@/enterprise/finance/domain/account.entity'

let categoryCounter = 0
let costCenterCounter = 0
let paymentMethodCounter = 0
let bankAccountCounter = 0

export function resetCategoryFactory() {
  categoryCounter = 0
}

export function resetCostCenterFactory() {
  costCenterCounter = 0
}

export function resetPaymentMethodFactory() {
  paymentMethodCounter = 0
}

export function resetBankAccountFactory() {
  bankAccountCounter = 0
}

export function resetAllCatalogFactories() {
  categoryCounter = 0
  costCenterCounter = 0
  paymentMethodCounter = 0
  bankAccountCounter = 0
}

export function createCategory(overrides?: Partial<AccountCategory>): AccountCategory {
  categoryCounter++
  const now = new Date()
  return {
    id: overrides?.id ?? categoryCounter,
    name: overrides?.name ?? `Category ${categoryCounter}`,
    description: overrides?.description ?? null,
    isActive: overrides?.isActive ?? true,
    color: overrides?.color ?? null,
    createdAt: overrides?.createdAt ?? now,
    updatedAt: overrides?.updatedAt ?? now,
  }
}

export function createCostCenter(overrides?: Partial<CostCenter>): CostCenter {
  costCenterCounter++
  const now = new Date()
  return {
    id: overrides?.id ?? costCenterCounter,
    code: overrides?.code ?? `CC-${String(costCenterCounter).padStart(3, '0')}`,
    name: overrides?.name ?? `Cost Center ${costCenterCounter}`,
    description: overrides?.description ?? null,
    isActive: overrides?.isActive ?? true,
    budget: overrides?.budget ?? null,
    manager: overrides?.manager ?? null,
    createdAt: overrides?.createdAt ?? now,
    updatedAt: overrides?.updatedAt ?? now,
  }
}

export function createPaymentMethod(overrides?: Partial<PaymentMethod>): PaymentMethod {
  paymentMethodCounter++
  const now = new Date()
  return {
    id: overrides?.id ?? paymentMethodCounter,
    name: overrides?.name ?? `Payment Method ${paymentMethodCounter}`,
    description: overrides?.description ?? null,
    isActive: overrides?.isActive ?? true,
    createdAt: overrides?.createdAt ?? now,
    updatedAt: overrides?.updatedAt ?? now,
  }
}

export function createBankAccount(overrides?: Partial<BankAccount>): BankAccount {
  bankAccountCounter++
  const now = new Date()
  return {
    id: overrides?.id ?? bankAccountCounter,
    bankName: overrides?.bankName ?? `Bank ${bankAccountCounter}`,
    bankImage: overrides?.bankImage ?? null,
    accountNumber:
      overrides?.accountNumber ??
      `${String(bankAccountCounter).padStart(8, '0')}-${bankAccountCounter}`,
    agency: overrides?.agency ?? `${String(bankAccountCounter).padStart(4, '0')}`,
    accountType: overrides?.accountType ?? 'Corrente',
    description: overrides?.description ?? null,
    isActive: overrides?.isActive ?? true,
    createdAt: overrides?.createdAt ?? now,
    updatedAt: overrides?.updatedAt ?? now,
  }
}
