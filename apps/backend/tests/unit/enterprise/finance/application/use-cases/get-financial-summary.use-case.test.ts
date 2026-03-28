import { beforeEach, describe, expect, it } from 'bun:test'
import { GetFinancialSummaryUseCase } from '@/enterprise/finance/application/use-cases/get-financial-summary.use-case'
import { createAccount, resetAccountFactory } from '../../../../factories/account.factory'
import { createMockAccountRepository } from '../../../../mocks/account.repository.mock'

describe('GetFinancialSummaryUseCase', () => {
  let useCase: GetFinancialSummaryUseCase
  let mockRepo: ReturnType<typeof createMockAccountRepository>

  beforeEach(() => {
    resetAccountFactory()
    mockRepo = createMockAccountRepository()
    useCase = new GetFinancialSummaryUseCase(mockRepo)
  })

  it('should return financial summary with pending, overdue, and dueToday', async () => {
    const pendingAccounts = [
      createAccount({
        id: 1,
        status: 'Pendente',
        value: '1000.00',
        dueDate: new Date('2026-12-31'),
      }),
    ]
    const paidAccounts = [createAccount({ id: 2, status: 'Pago', value: '500.00' })]
    const overdueAccounts = [createAccount({ id: 3, status: 'Vencido', value: '200.00' })]

    // findByStatus is called for 'Pendente' and 'Pago', findOverdue for overdue
    let findByStatusCallCount = 0
    ;(mockRepo.findByStatus as Function).mockImplementation(async (status: string) => {
      findByStatusCallCount++
      if (status === 'Pendente') return pendingAccounts
      if (status === 'Pago') return paidAccounts
      return []
    })
    ;(mockRepo.findOverdue as Function).mockImplementation(async () => overdueAccounts)

    const result = await useCase.execute()

    expect(result.pending.count).toBe(1)
    expect(result.overdue.count).toBe(1)
    expect(result.dueToday.count).toBe(0) // dueDate is 2026-12-31, not today
  })

  it('should include paid summary for pagar accountType', async () => {
    ;(mockRepo.findByStatus as Function).mockImplementation(async (status: string) => {
      if (status === 'Pago') return [createAccount({ id: 1, value: '1000.00' })]
      return []
    })
    ;(mockRepo.findOverdue as Function).mockImplementation(async () => [])

    const result = await useCase.execute({ accountType: 'pagar' })

    expect(result.paid).toBeDefined()
    expect(result.paid!.count).toBe(1)
    expect(result.received).toBeUndefined()
  })

  it('should include received and vehicles summary for receber accountType', async () => {
    const vehicleAccount = createAccount({
      id: 1,
      value: '800.00',
      description: 'Transporte de carga',
    })
    ;(mockRepo.findByStatus as Function).mockImplementation(async (status: string) => {
      if (status === 'Pendente') return [vehicleAccount]
      if (status === 'Pago') return [createAccount({ id: 2, value: '600.00' })]
      return []
    })
    ;(mockRepo.findOverdue as Function).mockImplementation(async () => [])

    const result = await useCase.execute({ accountType: 'receber' })

    expect(result.received).toBeDefined()
    expect(result.received!.count).toBe(1)
    expect(result.vehicles).toBeDefined()
    expect(result.vehicles!.count).toBe(1)
    expect(result.paid).toBeUndefined()
  })

  it('should include both paid and received when no accountType specified', async () => {
    ;(mockRepo.findByStatus as Function).mockImplementation(async (status: string) => {
      if (status === 'Pago') return [createAccount({ id: 1, value: '500.00' })]
      return []
    })
    ;(mockRepo.findOverdue as Function).mockImplementation(async () => [])

    const result = await useCase.execute()

    expect(result.paid).toBeDefined()
    expect(result.received).toBeDefined()
  })

  it('should count accounts due today', async () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const dueTodayAccount = createAccount({
      id: 1,
      status: 'Pendente',
      value: '300.00',
      dueDate: today,
    })

    ;(mockRepo.findByStatus as Function).mockImplementation(async (status: string) => {
      if (status === 'Pendente') return [dueTodayAccount]
      return []
    })
    ;(mockRepo.findOverdue as Function).mockImplementation(async () => [])

    const result = await useCase.execute()

    expect(result.dueToday.count).toBe(1)
  })

  it('should format currency values in Brazilian Real', async () => {
    ;(mockRepo.findByStatus as Function).mockImplementation(async () => [])
    ;(mockRepo.findOverdue as Function).mockImplementation(async () => [])

    const result = await useCase.execute()

    expect(result.pending.total).toContain('R$')
  })

  it('should detect vehicle accounts by category', async () => {
    const vehicleByCategory = createAccount({
      id: 1,
      value: '500.00',
      category: 'Veiculo pesado',
    })

    ;(mockRepo.findByStatus as Function).mockImplementation(async (status: string) => {
      if (status === 'Pendente') return [vehicleByCategory]
      if (status === 'Pago') return []
      return []
    })
    ;(mockRepo.findOverdue as Function).mockImplementation(async () => [])

    const result = await useCase.execute({ accountType: 'receber' })

    expect(result.vehicles).toBeDefined()
    expect(result.vehicles!.count).toBe(1)
  })
})
