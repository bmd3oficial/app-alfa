import type { AccountType, FinancialSummary } from '@/enterprise/finance/domain/account.entity'
import type { AccountRepository } from '@/enterprise/finance/domain/account.repository'

export interface GetFinancialSummaryInput {
  accountType?: AccountType
}

function formatCurrency(value: number): string {
  return `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function sumValues(accounts: Array<{ value: string }>): number {
  return accounts.reduce((sum, acc) => sum + parseFloat(acc.value || '0'), 0)
}

export class GetFinancialSummaryUseCase {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(input: GetFinancialSummaryInput = {}): Promise<FinancialSummary> {
    const [pendingAccounts, paidAccounts, overdueAccounts] = await Promise.all([
      this.accountRepository.findByStatus('Pendente', input.accountType),
      this.accountRepository.findByStatus('Pago', input.accountType),
      this.accountRepository.findOverdue(input.accountType),
    ])

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const dueTodayAccounts = pendingAccounts.filter((acc) => {
      const dueDate = new Date(acc.dueDate)
      dueDate.setHours(0, 0, 0, 0)
      return dueDate.getTime() === today.getTime()
    })

    const pendingTotal = sumValues(pendingAccounts)
    const paidTotal = sumValues(paidAccounts)
    const overdueTotal = sumValues(overdueAccounts)
    const dueTodayTotal = sumValues(dueTodayAccounts)

    const result: FinancialSummary = {
      pending: {
        count: pendingAccounts.length,
        total: formatCurrency(pendingTotal),
      },
      overdue: {
        count: overdueAccounts.length,
        total: formatCurrency(overdueTotal),
      },
      dueToday: {
        count: dueTodayAccounts.length,
        total: formatCurrency(dueTodayTotal),
      },
    }

    if (input.accountType === 'pagar') {
      result.paid = {
        count: paidAccounts.length,
        total: formatCurrency(paidTotal),
      }
    } else if (input.accountType === 'receber') {
      result.received = {
        count: paidAccounts.length,
        total: formatCurrency(paidTotal),
      }
      // Vehicle accounts filter
      const vehicleAccounts = [...pendingAccounts, ...paidAccounts].filter(
        (acc) =>
          (acc.description &&
            (acc.description.toLowerCase().includes('transporte') ||
              acc.description.toLowerCase().includes('veiculo'))) ||
          (acc.category &&
            (acc.category.toLowerCase().includes('transporte') ||
              acc.category.toLowerCase().includes('veiculo')))
      )
      result.vehicles = {
        count: vehicleAccounts.length,
        total: formatCurrency(sumValues(vehicleAccounts)),
      }
    } else {
      result.paid = {
        count: paidAccounts.length,
        total: formatCurrency(paidTotal),
      }
      result.received = {
        count: paidAccounts.length,
        total: formatCurrency(paidTotal),
      }
    }

    return result
  }
}
