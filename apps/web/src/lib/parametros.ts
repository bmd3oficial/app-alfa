import api from './api'
import { unwrapResponse } from './api-helpers'

export interface CostCenter {
  id: number
  code: string
  name: string
  description?: string
  is_active: boolean
  created_at: string
  updated_at?: string
}

export interface Category {
  id: number
  name: string
  description?: string
  is_active: boolean
  created_at: string
  updated_at?: string
}

export interface PaymentMethod {
  id: number
  name: string
  description?: string
  is_active: boolean
  created_at: string
  updated_at?: string
}

export interface BankAccount {
  id: number
  bank_name: string
  bank_image?: string
  account_number: string
  agency: string
  account_type: string
  description?: string
  is_active: boolean
  created_at: string
  updated_at?: string
}

export interface CostCenterCreateData {
  code: string
  name: string
  description?: string
  is_active?: boolean
}

export interface CategoryCreateData {
  name: string
  description?: string
  is_active?: boolean
}

export interface PaymentMethodCreateData {
  name: string
  description?: string
  is_active?: boolean
}

export interface BankAccountCreateData {
  bank_name: string
  bank_image?: string
  account_number: string
  agency: string
  account_type: string
  description?: string
  is_active?: boolean
}

export interface BankAccountUpdateData {
  bank_name?: string
  bank_image?: string
  account_number?: string
  agency?: string
  account_type?: string
  description?: string
  is_active?: boolean
}

export interface ParametersFilter {
  search?: string
  is_active?: boolean
  limit?: number
  offset?: number
}

// Cost Centers Service
export const costCenterService = {
  async getCostCenters(filters?: ParametersFilter): Promise<CostCenter[]> {
    const params = new URLSearchParams()

    if (filters?.is_active !== undefined) {
      params.append('active_only', filters.is_active.toString())
    } else {
      params.append('active_only', 'false')
    }
    if (filters?.limit) params.append('limit', filters.limit.toString())
    if (filters?.offset) params.append('offset', filters.offset.toString())

    const response = await api.get(`/api/v1/financeiro/cost-centers?${params.toString()}`)
    let data: CostCenter[] = unwrapResponse(response.data)

    if (filters?.search) {
      const searchLower = filters.search.toLowerCase()
      data = data.filter((item: CostCenter) =>
        item.name.toLowerCase().includes(searchLower) ||
        item.code.toLowerCase().includes(searchLower) ||
        (item.description && item.description.toLowerCase().includes(searchLower))
      )
    }

    return data
  },

  async getCostCenter(id: number): Promise<CostCenter> {
    const response = await api.get(`/api/v1/financeiro/cost-centers/${id}`)
    return unwrapResponse(response.data)
  },

  async createCostCenter(data: CostCenterCreateData): Promise<CostCenter> {
    const response = await api.post('/api/v1/financeiro/cost-centers', data)
    return unwrapResponse(response.data)
  },

  async updateCostCenter(id: number, data: Partial<CostCenterCreateData>): Promise<CostCenter> {
    const response = await api.put(`/api/v1/financeiro/cost-centers/${id}`, data)
    return unwrapResponse(response.data)
  },

  async deleteCostCenter(id: number): Promise<void> {
    await api.delete(`/api/v1/financeiro/cost-centers/${id}`)
  },
}

// Categories Service (transaction types)
export const categoryService = {
  async getCategories(filters?: ParametersFilter): Promise<Category[]> {
    const params = new URLSearchParams()

    if (filters?.is_active !== undefined) {
      params.append('active_only', filters.is_active.toString())
    } else {
      params.append('active_only', 'false')
    }
    if (filters?.limit) params.append('limit', filters.limit.toString())
    if (filters?.offset) params.append('offset', filters.offset.toString())

    const response = await api.get(`/api/v1/financeiro/transaction-types?${params.toString()}`)
    let data: Category[] = unwrapResponse(response.data)

    if (filters?.search) {
      const searchLower = filters.search.toLowerCase()
      data = data.filter((item: Category) =>
        item.name.toLowerCase().includes(searchLower) ||
        (item.description && item.description.toLowerCase().includes(searchLower))
      )
    }

    return data
  },

  async getCategory(id: number): Promise<Category> {
    const response = await api.get(`/api/v1/financeiro/transaction-types/${id}`)
    return unwrapResponse(response.data)
  },

  async createCategory(data: CategoryCreateData): Promise<Category> {
    const response = await api.post('/api/v1/financeiro/transaction-types', data)
    return unwrapResponse(response.data)
  },

  async updateCategory(id: number, data: Partial<CategoryCreateData>): Promise<Category> {
    const response = await api.put(`/api/v1/financeiro/transaction-types/${id}`, data)
    return unwrapResponse(response.data)
  },

  async deleteCategory(id: number): Promise<void> {
    await api.delete(`/api/v1/financeiro/transaction-types/${id}`)
  },
}

// Payment Methods Service
export const paymentMethodService = {
  async getPaymentMethods(filters?: ParametersFilter): Promise<PaymentMethod[]> {
    const params = new URLSearchParams()

    if (filters?.is_active !== undefined) {
      params.append('active_only', filters.is_active.toString())
    } else {
      params.append('active_only', 'false')
    }
    if (filters?.limit) params.append('limit', filters.limit.toString())
    if (filters?.offset) params.append('offset', filters.offset.toString())

    const response = await api.get(`/api/v1/financeiro/payment-methods?${params.toString()}`)
    let data: PaymentMethod[] = unwrapResponse(response.data)

    if (filters?.search) {
      const searchLower = filters.search.toLowerCase()
      data = data.filter((item: PaymentMethod) =>
        item.name.toLowerCase().includes(searchLower) ||
        (item.description && item.description.toLowerCase().includes(searchLower))
      )
    }

    return data
  },

  async getPaymentMethod(id: number): Promise<PaymentMethod> {
    const response = await api.get(`/api/v1/financeiro/payment-methods/${id}`)
    return unwrapResponse(response.data)
  },

  async createPaymentMethod(data: PaymentMethodCreateData): Promise<PaymentMethod> {
    const response = await api.post('/api/v1/financeiro/payment-methods', data)
    return unwrapResponse(response.data)
  },

  async updatePaymentMethod(id: number, data: Partial<PaymentMethodCreateData>): Promise<PaymentMethod> {
    const response = await api.put(`/api/v1/financeiro/payment-methods/${id}`, data)
    return unwrapResponse(response.data)
  },

  async deletePaymentMethod(id: number): Promise<void> {
    await api.delete(`/api/v1/financeiro/payment-methods/${id}`)
  }
}

// Bank Accounts Service
// TODO: Check if bank accounts endpoint exists in new backend
export const bankAccountService = {
  async getBankAccounts(filters?: ParametersFilter): Promise<BankAccount[]> {
    const params = new URLSearchParams()

    if (filters?.is_active !== undefined) {
      params.append("active_only", filters.is_active.toString())
    } else {
      params.append("active_only", "false")
    }
    if (filters?.limit) params.append("limit", filters.limit.toString())
    if (filters?.offset) params.append("offset", filters.offset.toString())

    const response = await api.get(`/api/v1/financeiro/bank-accounts?${params.toString()}`)
    let data: BankAccount[] = unwrapResponse(response.data)

    if (filters?.search) {
      const searchLower = filters.search.toLowerCase()
      data = data.filter((item: BankAccount) =>
        item.bank_name.toLowerCase().includes(searchLower) ||
        item.account_number.toLowerCase().includes(searchLower) ||
        item.agency.toLowerCase().includes(searchLower) ||
        item.account_type.toLowerCase().includes(searchLower) ||
        (item.description && item.description.toLowerCase().includes(searchLower))
      )
    }

    return data
  },

  async getBankAccount(id: number): Promise<BankAccount> {
    const response = await api.get(`/api/v1/financeiro/bank-accounts/${id}`)
    return unwrapResponse(response.data)
  },

  async createBankAccount(data: BankAccountCreateData): Promise<BankAccount> {
    const response = await api.post("/api/v1/financeiro/bank-accounts", data)
    return unwrapResponse(response.data)
  },

  async updateBankAccount(id: number, data: Partial<BankAccountUpdateData>): Promise<BankAccount> {
    const response = await api.put(`/api/v1/financeiro/bank-accounts/${id}`, data)
    return unwrapResponse(response.data)
  },

  async deleteBankAccount(id: number): Promise<void> {
    await api.delete(`/api/v1/financeiro/bank-accounts/${id}`)
  }
}

// Combined service for easier usage
export const parametersService = {
  costCenters: costCenterService,
  categories: categoryService,
  paymentMethods: paymentMethodService,
  bankAccounts: bankAccountService
}
