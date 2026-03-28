/**
 * Contract status enumeration.
 * Matches the PostgreSQL enum 'contract_status'.
 */
export type ContractStatus = 'Ativo' | 'Inativo' | 'Suspenso' | 'Encerrado' | 'Vencido'

export const CONTRACT_STATUSES = ['Ativo', 'Inativo', 'Suspenso', 'Encerrado', 'Vencido'] as const

/**
 * Contract entity - aggregate root for the Contracts bounded context.
 */
export interface Contract {
  id: number
  contractNumber: string | null
  title: string
  description: string | null
  contractType: string | null
  clientId: number
  contractValue: string | null
  monthlyValue: string | null
  unitType: string | null
  totalQuantity: string | null
  consumedQuantity: string | null
  unitPrice: string | null
  pricePerTon: string | null
  issRate: string | null
  irRate: string | null
  localColeta: string | null
  valorDisposicao: string | null
  valorCobrado: string | null
  valorViagem: string | null
  valorKmRodado: string | null
  aliquota: string | null
  startDate: Date
  endDate: Date
  signingDate: Date | null
  status: ContractStatus
  progressPercentage: number | null
  paymentTerms: string | null
  deliveryTerms: string | null
  billingFrequency: string | null
  observations: string | null
  contractConditions: string | null
  renewalTerms: string | null
  notificationCount: number | null
  alertDaysBeforeExpiry: number | null
  autoRenewal: boolean | null
  renewalPeriodMonths: number | null
  userId: string
  version: number
  createdAt: Date
  updatedAt: Date
}

/**
 * Contract with client information for list views.
 */
export interface ContractWithClient extends Contract {
  client: {
    id: number
    razaoSocial: string | null
    cnpj: string | null
  } | null
}

/**
 * Simplified contract for dropdown selections.
 */
export interface ContractSimple {
  id: number
  contractNumber: string | null
  title: string
  clientId: number
  status: ContractStatus
}

/**
 * Contract summary statistics.
 */
export interface ContractSummary {
  total: number
  active: number
  inactive: number
  suspended: number
  closed: number
  expired: number
  totalValue: number
  totalQuantity: number
  consumedQuantity: number
}

/**
 * Expiring contract with days remaining.
 */
export interface ExpiringContract extends Contract {
  daysRemaining: number
  client: {
    id: number
    razaoSocial: string | null
    cnpj: string | null
  } | null
}

// Note: ContractAttachment is defined in contract-attachment.entity.ts
// to extend the shared Attachment interface from @/shared/domain/attachments
