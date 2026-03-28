/**
 * Supplier Contract Status
 */
export type SupplierContractStatus = 'Ativo' | 'Inativo' | 'Suspenso' | 'Encerrado'

/**
 * Supplier Contract Entity
 */
export interface SupplierContract {
  id: number
  supplierId: number
  contractNumber: string | null
  title: string
  description: string | null
  contractType: string | null
  contractValue: string | null
  monthlyValue: string | null
  unitType: string | null
  totalQuantity: string | null
  consumedQuantity: string | null
  startDate: Date
  endDate: Date
  status: SupplierContractStatus
  progressPercentage: number | null
  paymentTerms: string | null
  deliveryTerms: string | null
  observations: string | null
  notificationCount: number | null
  createdAt: Date
  updatedAt: Date
}

/**
 * Input for creating a supplier contract
 */
export interface CreateSupplierContractInput {
  supplierId: number
  contractNumber?: string | null
  title: string
  description?: string | null
  contractType?: string | null
  contractValue?: string | null
  monthlyValue?: string | null
  unitType?: string | null
  totalQuantity?: string | null
  startDate: Date
  endDate: Date
  status?: SupplierContractStatus
  paymentTerms?: string | null
  deliveryTerms?: string | null
  observations?: string | null
}

/**
 * Input for updating a supplier contract
 */
export interface UpdateSupplierContractInput {
  contractNumber?: string | null
  title?: string
  description?: string | null
  contractType?: string | null
  contractValue?: string | null
  monthlyValue?: string | null
  unitType?: string | null
  totalQuantity?: string | null
  consumedQuantity?: string | null
  startDate?: Date
  endDate?: Date
  status?: SupplierContractStatus
  progressPercentage?: number | null
  paymentTerms?: string | null
  deliveryTerms?: string | null
  observations?: string | null
}

/**
 * Options for listing supplier contracts
 */
export interface ListSupplierContractsOptions {
  supplierId?: number
  status?: SupplierContractStatus
  limit?: number
  offset?: number
}

/**
 * Result for listing supplier contracts with pagination
 */
export interface ListSupplierContractsResult {
  contracts: SupplierContract[]
  total: number
}
