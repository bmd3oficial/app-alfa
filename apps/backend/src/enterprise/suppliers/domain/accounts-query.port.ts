/**
 * Port (interface) for querying accounts data from the Finance BC.
 * This maintains proper BC boundaries by defining what data Suppliers BC needs
 * without directly depending on Finance BC internals.
 */

export interface AccountStats {
  totalAccounts: number
  pendingAccounts: number
  paidAccounts: number
  totalValue: number
  paidValue: number
}

export interface AccountTransaction {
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

export interface AccountsQueryPort {
  /**
   * Get aggregated account statistics for a supplier (by name match)
   */
  getStatsBySupplierNames(
    companyName: string | null,
    tradeName: string | null
  ): Promise<AccountStats>

  /**
   * Get account transactions for a supplier (by name match)
   */
  getTransactionsBySupplierNames(
    companyName: string | null,
    tradeName: string | null
  ): Promise<AccountTransaction[]>
}
