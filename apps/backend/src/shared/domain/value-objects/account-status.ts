import { z } from 'zod'

export const AccountStatusSchema = z
  .enum(['Pendente', 'Pago', 'Vencido', 'Cancelado'])
  .brand<'AccountStatus'>()

export type AccountStatus = z.infer<typeof AccountStatusSchema>

export const AccountTypeSchema = z.enum(['pagar', 'receber']).brand<'AccountType'>()

export type AccountType = z.infer<typeof AccountTypeSchema>

export const ACCOUNT_STATUS = {
  PENDENTE: 'Pendente' as const,
  PAGO: 'Pago' as const,
  VENCIDO: 'Vencido' as const,
  CANCELADO: 'Cancelado' as const,
} as const

export const ACCOUNT_TYPE = {
  PAGAR: 'pagar' as const,
  RECEBER: 'receber' as const,
} as const

export function createAccountStatus(status: string): AccountStatus {
  return AccountStatusSchema.parse(status)
}

export function isAccountPending(status: AccountStatus): boolean {
  return status === ACCOUNT_STATUS.PENDENTE
}

export function isAccountPaid(status: AccountStatus): boolean {
  return status === ACCOUNT_STATUS.PAGO
}

export function isAccountOverdue(status: AccountStatus): boolean {
  return status === ACCOUNT_STATUS.VENCIDO
}

export function canMarkAsPaid(status: AccountStatus): boolean {
  return status === ACCOUNT_STATUS.PENDENTE || status === ACCOUNT_STATUS.VENCIDO
}
