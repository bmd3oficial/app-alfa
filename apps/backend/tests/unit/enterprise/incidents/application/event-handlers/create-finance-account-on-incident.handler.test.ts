import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { CreateAccountUseCase } from '@/enterprise/finance/application/use-cases/create-account.use-case'
import { registerIncidentFinanceHandler } from '@/enterprise/incidents/application/event-handlers/create-finance-account-on-incident.handler'
import { INCIDENT_CREATED_EVENT } from '@/enterprise/incidents/domain/events/incident.events'
import { createDomainEvent } from '@/shared/domain/events/domain-event'
import type { EventHandler } from '@/shared/domain/events/event-bus'

describe('registerIncidentFinanceHandler', () => {
  let subscribedHandlers: Map<string, EventHandler[]>
  let mockCreateAccountUseCase: { execute: ReturnType<typeof mock> }

  const mockEventBus = {
    publish: mock(async () => {}),
    publishAll: mock(async () => {}),
    subscribe: mock((eventName: string, handler: EventHandler) => {
      const handlers = subscribedHandlers.get(eventName) ?? []
      handlers.push(handler)
      subscribedHandlers.set(eventName, handlers)
    }),
    unsubscribe: mock(() => {}),
  }

  beforeEach(() => {
    subscribedHandlers = new Map()
    mockCreateAccountUseCase = {
      execute: mock(async () => ({
        id: 100,
        transactionType: 'Custo Operacional',
        responsible: 'Test Driver',
        value: '500.00',
        dueDate: new Date(),
        provider: 'Ocorrencia: Acidente',
        accountType: 'pagar' as const,
        status: 'Pendente' as const,
        paymentDate: null,
        paymentAccount: null,
        interest: '0',
        fine: '0',
        discount: '0',
        amountPaid: null,
        description: 'Custo da ocorrencia #1: Test',
        paymentMethod: null,
        referenceNumber: 'OC-1',
        category: 'Operacional',
        costCenter: null,
        installments: null,
        userId: 'user-1',
        createdAt: new Date(),
        updatedAt: new Date(),
        paidAt: null,
      })),
    }

    ;(mockEventBus.subscribe as ReturnType<typeof mock>).mockClear()
    registerIncidentFinanceHandler(
      mockEventBus,
      mockCreateAccountUseCase as unknown as CreateAccountUseCase
    )
  })

  it('should subscribe to incident.created event', () => {
    expect(mockEventBus.subscribe).toHaveBeenCalledTimes(1)
    expect(subscribedHandlers.has(INCIDENT_CREATED_EVENT)).toBe(true)
  })

  it('should create finance account when incident value > 0', async () => {
    const event = createDomainEvent(INCIDENT_CREATED_EVENT, '1', {
      incidentId: 1,
      incidentType: 'Acidente',
      driver: 'Test Driver',
      location: 'Test Location',
      value: '500.00',
      description: 'Test description',
      userId: 'user-1',
    })

    const handlers = subscribedHandlers.get(INCIDENT_CREATED_EVENT)!
    await handlers[0](event)

    expect(mockCreateAccountUseCase.execute).toHaveBeenCalledTimes(1)
    const callArgs = mockCreateAccountUseCase.execute.mock.calls[0][0]
    expect(callArgs.transactionType).toBe('Custo Operacional')
    expect(callArgs.responsible).toBe('Test Driver')
    expect(callArgs.value).toBe('500.00')
    expect(callArgs.accountType).toBe('pagar')
    expect(callArgs.category).toBe('Operacional')
    expect(callArgs.referenceNumber).toBe('OC-1')
    expect(callArgs.userId).toBe('user-1')
    expect(callArgs.description).toContain('Custo da ocorrencia #1')
  })

  it('should NOT create finance account when value is null', async () => {
    const event = createDomainEvent(INCIDENT_CREATED_EVENT, '2', {
      incidentId: 2,
      incidentType: 'Avaria',
      driver: 'Driver 2',
      location: 'Location 2',
      value: null,
      description: 'No value incident',
      userId: 'user-2',
    })

    const handlers = subscribedHandlers.get(INCIDENT_CREATED_EVENT)!
    await handlers[0](event)

    expect(mockCreateAccountUseCase.execute).not.toHaveBeenCalled()
  })

  it('should NOT create finance account when value is 0', async () => {
    const event = createDomainEvent(INCIDENT_CREATED_EVENT, '3', {
      incidentId: 3,
      incidentType: 'Extravio',
      driver: 'Driver 3',
      location: 'Location 3',
      value: '0',
      description: 'Zero value incident',
      userId: 'user-3',
    })

    const handlers = subscribedHandlers.get(INCIDENT_CREATED_EVENT)!
    await handlers[0](event)

    expect(mockCreateAccountUseCase.execute).not.toHaveBeenCalled()
  })

  it('should NOT create finance account when value is negative', async () => {
    const event = createDomainEvent(INCIDENT_CREATED_EVENT, '4', {
      incidentId: 4,
      incidentType: 'Avaria',
      driver: 'Driver 4',
      location: 'Location 4',
      value: '-100',
      description: 'Negative value incident',
      userId: 'user-4',
    })

    const handlers = subscribedHandlers.get(INCIDENT_CREATED_EVENT)!
    await handlers[0](event)

    expect(mockCreateAccountUseCase.execute).not.toHaveBeenCalled()
  })

  it('should not throw when finance account creation fails', async () => {
    // Replace execute with a failing implementation for this test
    const failingUseCase = {
      execute: mock(async () => {
        throw new Error('DB connection failed')
      }),
    }

    // Re-register with the failing use case
    const localHandlers = new Map<string, EventHandler[]>()
    const localEventBus = {
      publish: mock(async () => {}),
      publishAll: mock(async () => {}),
      subscribe: mock((eventName: string, handler: EventHandler) => {
        const handlers = localHandlers.get(eventName) ?? []
        handlers.push(handler)
        localHandlers.set(eventName, handlers)
      }),
      unsubscribe: mock(() => {}),
    }

    registerIncidentFinanceHandler(localEventBus, failingUseCase as unknown as CreateAccountUseCase)

    const event = createDomainEvent(INCIDENT_CREATED_EVENT, '5', {
      incidentId: 5,
      incidentType: 'Roubo',
      driver: 'Driver 5',
      location: 'Location 5',
      value: '1000.00',
      description: 'Should not throw',
      userId: 'user-5',
    })

    const handlers = localHandlers.get(INCIDENT_CREATED_EVENT)!
    // Should not throw - errors are caught and logged
    await expect(handlers[0](event)).resolves.toBeUndefined()
    expect(failingUseCase.execute).toHaveBeenCalledTimes(1)
  })

  it('should use incident description in account description', async () => {
    const event = createDomainEvent(INCIDENT_CREATED_EVENT, '6', {
      incidentId: 6,
      incidentType: 'Acidente',
      driver: 'Driver 6',
      location: 'Location 6',
      value: '200.00',
      description: 'Custom description here',
      userId: 'user-6',
    })

    const handlers = subscribedHandlers.get(INCIDENT_CREATED_EVENT)!
    await handlers[0](event)

    const callArgs = mockCreateAccountUseCase.execute.mock.calls[0][0]
    expect(callArgs.description).toContain('Custom description here')
  })

  it('should fallback to incident type when description is null', async () => {
    const event = createDomainEvent(INCIDENT_CREATED_EVENT, '7', {
      incidentId: 7,
      incidentType: 'Roubo',
      driver: 'Driver 7',
      location: 'Location 7',
      value: '300.00',
      description: null,
      userId: 'user-7',
    })

    const handlers = subscribedHandlers.get(INCIDENT_CREATED_EVENT)!
    await handlers[0](event)

    const callArgs = mockCreateAccountUseCase.execute.mock.calls[0][0]
    expect(callArgs.description).toContain('Roubo')
  })
})
