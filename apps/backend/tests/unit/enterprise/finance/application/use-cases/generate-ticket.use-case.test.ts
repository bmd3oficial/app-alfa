import { beforeEach, describe, expect, it } from 'bun:test'
import { GenerateTicketUseCase } from '@/enterprise/finance/application/use-cases/generate-ticket.use-case'
import { AccountNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'
import { createAccount, resetAccountFactory } from '../../../../factories/account.factory'
import { createMockAccountRepository } from '../../../../mocks/account.repository.mock'

describe('GenerateTicketUseCase', () => {
  let useCase: GenerateTicketUseCase
  let mockRepo: ReturnType<typeof createMockAccountRepository>

  beforeEach(() => {
    resetAccountFactory()
    mockRepo = createMockAccountRepository()
    useCase = new GenerateTicketUseCase(mockRepo)
  })

  it('should generate ticket for existing account', async () => {
    const account = createAccount({
      id: 1,
      transactionType: 'Despesa',
      responsible: 'John',
      value: '1500.00',
      dueDate: new Date('2026-03-15'),
      provider: 'Fornecedor A',
      status: 'Pendente',
      description: 'Monthly payment',
    })
    mockRepo._setFindByIdResult(account)

    const result = await useCase.execute({ accountId: 1, generatedBy: 'admin' })

    expect(result.message).toBe('Ticket generated successfully')
    expect(result.ticket.account_id).toBe(1)
    expect(result.ticket.transaction_type).toBe('Despesa')
    expect(result.ticket.responsible).toBe('John')
    expect(result.ticket.value).toBe('1500.00')
    expect(result.ticket.provider).toBe('Fornecedor A')
    expect(result.ticket.status).toBe('Pendente')
    expect(result.ticket.description).toBe('Monthly payment')
    expect(result.ticket.generated_by).toBe('admin')
    expect(result.ticket.ticket_number).toMatch(/^TKT-000001-\d{8}$/)
    expect(result.ticket.generated_at).toBeDefined()
    expect(result.ticket.due_date).toBeDefined()
  })

  it('should throw AccountNotFoundError when account does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ accountId: 999, generatedBy: 'admin' })).rejects.toThrow(
      AccountNotFoundError
    )
  })

  it('should format ticket number with zero-padded account id', async () => {
    const account = createAccount({ id: 42 })
    mockRepo._setFindByIdResult(account)

    const result = await useCase.execute({ accountId: 42, generatedBy: 'admin' })

    expect(result.ticket.ticket_number).toContain('TKT-000042-')
  })

  it('should include ISO date strings', async () => {
    const dueDate = new Date('2026-06-15T00:00:00Z')
    const account = createAccount({ id: 1, dueDate })
    mockRepo._setFindByIdResult(account)

    const result = await useCase.execute({ accountId: 1, generatedBy: 'admin' })

    expect(result.ticket.due_date).toBe(dueDate.toISOString())
    // generated_at should be a valid ISO string
    expect(() => new Date(result.ticket.generated_at)).not.toThrow()
  })
})
