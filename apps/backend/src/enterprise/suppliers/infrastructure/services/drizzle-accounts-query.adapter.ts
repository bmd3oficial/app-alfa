import { desc, eq, or, sql } from 'drizzle-orm'
import type { Database } from '@/shared/infra/database/connection'
import { accounts } from '@/shared/infra/database/schema/finance'
import type {
  AccountStats,
  AccountsQueryPort,
  AccountTransaction,
} from '../../domain/accounts-query.port'

/**
 * Adapter that implements the AccountsQueryPort by querying the Finance BC's accounts table.
 * This adapter bridges the Suppliers BC with Finance BC data in a controlled manner.
 *
 * Note: In a more complex system, this could be replaced with:
 * - An HTTP client that calls Finance BC's API
 * - An event-sourced read model maintained by domain events
 */
export class DrizzleAccountsQueryAdapter implements AccountsQueryPort {
  constructor(private readonly db: Database) {}

  async getStatsBySupplierNames(
    companyName: string | null,
    tradeName: string | null
  ): Promise<AccountStats> {
    const nameConditions = []
    if (companyName) {
      nameConditions.push(eq(accounts.provider, companyName))
    }
    if (tradeName) {
      nameConditions.push(eq(accounts.provider, tradeName))
    }

    if (nameConditions.length === 0) {
      return {
        totalAccounts: 0,
        pendingAccounts: 0,
        paidAccounts: 0,
        totalValue: 0,
        paidValue: 0,
      }
    }

    const result = await this.db
      .select({
        totalAccounts: sql<number>`COUNT(*)::int`,
        pendingAccounts: sql<number>`SUM(CASE WHEN ${accounts.status} = 'Pendente' THEN 1 ELSE 0 END)::int`,
        paidAccounts: sql<number>`SUM(CASE WHEN ${accounts.status} = 'Pago' THEN 1 ELSE 0 END)::int`,
        totalValue: sql<number>`COALESCE(SUM(${accounts.value}), 0)::numeric`,
        paidValue: sql<number>`COALESCE(SUM(CASE WHEN ${accounts.status} = 'Pago' THEN ${accounts.amountPaid} ELSE 0 END), 0)::numeric`,
      })
      .from(accounts)
      .where(or(...nameConditions))

    const stats = result[0]
    return {
      totalAccounts: stats?.totalAccounts ?? 0,
      pendingAccounts: Number(stats?.pendingAccounts ?? 0),
      paidAccounts: Number(stats?.paidAccounts ?? 0),
      totalValue: Number(stats?.totalValue ?? 0),
      paidValue: Number(stats?.paidValue ?? 0),
    }
  }

  async getTransactionsBySupplierNames(
    companyName: string | null,
    tradeName: string | null
  ): Promise<AccountTransaction[]> {
    const nameConditions = []
    if (companyName) {
      nameConditions.push(eq(accounts.provider, companyName))
    }
    if (tradeName) {
      nameConditions.push(eq(accounts.provider, tradeName))
    }

    if (nameConditions.length === 0) {
      return []
    }

    const result = await this.db
      .select({
        id: accounts.id,
        transactionType: accounts.transactionType,
        responsible: accounts.responsible,
        value: accounts.value,
        dueDate: accounts.dueDate,
        status: accounts.status,
        paymentDate: accounts.paymentDate,
        description: accounts.description,
        createdAt: accounts.createdAt,
      })
      .from(accounts)
      .where(or(...nameConditions))
      .orderBy(desc(accounts.dueDate))

    return result as AccountTransaction[]
  }
}
