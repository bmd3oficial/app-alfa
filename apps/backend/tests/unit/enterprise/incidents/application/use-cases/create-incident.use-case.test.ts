import { beforeEach, describe, expect, it } from 'bun:test'
import { CreateIncidentUseCase } from '@/enterprise/incidents/application/use-cases/create-incident.use-case'
import { INCIDENT_CREATED_EVENT } from '@/enterprise/incidents/domain/events/incident.events'
import { createIncident, resetIncidentFactory } from '../../../../factories/incident.factory'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockIncidentRepository } from '../../../../mocks/incident.repository.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('CreateIncidentUseCase', () => {
  let useCase: CreateIncidentUseCase
  let mockRepo: ReturnType<typeof createMockIncidentRepository>
  let mockEventBus: ReturnType<typeof createMockEventBus>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetIncidentFactory()
    mockRepo = createMockIncidentRepository()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()
    useCase = new CreateIncidentUseCase(mockRepo, mockUow, mockEventBus)
  })

  it('should create incident and publish event', async () => {
    const created = createIncident({ id: 1, value: '500.00' })
    mockRepo._setCreateResult(created)

    const result = await useCase.execute({
      incidentType: 'Acidente',
      driver: 'Driver 1',
      location: 'Location 1',
      date: '2026-01-15',
      time: '14:30',
      value: '500.00',
      userId: 'user-1',
    })

    expect(result).toEqual(created)
    expect(mockRepo.txCreate).toHaveBeenCalledTimes(1)
    expect(mockUow._getTransactionCount()).toBe(1)

    // Event should always be published
    const events = mockEventBus._getPublishedEvents()
    expect(events).toHaveLength(1)
    expect(events[0].eventName).toBe(INCIDENT_CREATED_EVENT)
    expect(events[0].aggregateId).toBe('1')
  })

  it('should create incident with value=0 and still publish event', async () => {
    const created = createIncident({ id: 2, value: '0' })
    mockRepo._setCreateResult(created)

    const result = await useCase.execute({
      incidentType: 'Avaria',
      driver: 'Driver 2',
      location: 'Location 2',
      date: '2026-01-15',
      time: '10:00',
      value: '0',
      userId: 'user-2',
    })

    expect(result).toEqual(created)

    // Event is always published (the handler decides whether to create a finance account)
    const events = mockEventBus._getPublishedEvents()
    expect(events).toHaveLength(1)
    expect(events[0].eventName).toBe(INCIDENT_CREATED_EVENT)
  })

  it('should create incident without value and publish event', async () => {
    const created = createIncident({ id: 3, value: null })
    mockRepo._setCreateResult(created)

    const result = await useCase.execute({
      incidentType: 'Extravio',
      driver: 'Driver 3',
      location: 'Location 3',
      date: '2026-01-15',
      time: '08:00',
      userId: 'user-3',
    })

    expect(result).toEqual(created)

    const events = mockEventBus._getPublishedEvents()
    expect(events).toHaveLength(1)
    expect(events[0].eventName).toBe(INCIDENT_CREATED_EVENT)
    expect((events[0].payload as Record<string, unknown>).value).toBeNull()
  })

  it('should set default status to Pendente', async () => {
    const created = createIncident({ id: 4, status: 'Pendente' })
    mockRepo._setCreateResult(created)

    await useCase.execute({
      incidentType: 'Acidente',
      driver: 'Driver 4',
      location: 'Location 4',
      date: '2026-01-15',
      time: '14:30',
      userId: 'user-4',
    })

    const callArgs = (mockRepo.txCreate as Function).mock.calls[0]
    expect(callArgs[1].status).toBe('Pendente')
  })

  it('should include all fields in event payload', async () => {
    const created = createIncident({
      id: 5,
      incidentType: 'Roubo',
      driver: 'Driver 5',
      location: 'Location 5',
      value: '1000.00',
      description: 'Test description',
      userId: 'user-5',
    })
    mockRepo._setCreateResult(created)

    await useCase.execute({
      incidentType: 'Roubo',
      driver: 'Driver 5',
      location: 'Location 5',
      date: '2026-01-15',
      time: '14:30',
      value: '1000.00',
      description: 'Test description',
      userId: 'user-5',
    })

    const events = mockEventBus._getPublishedEvents()
    const payload = events[0].payload as Record<string, unknown>
    expect(payload.incidentId).toBe(5)
    expect(payload.incidentType).toBe('Roubo')
    expect(payload.driver).toBe('Driver 5')
    expect(payload.location).toBe('Location 5')
    expect(payload.value).toBe('1000.00')
    expect(payload.description).toBe('Test description')
    expect(payload.userId).toBe('user-5')
  })
})
