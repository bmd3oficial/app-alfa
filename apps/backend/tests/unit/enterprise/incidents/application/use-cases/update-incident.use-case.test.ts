import { beforeEach, describe, expect, it } from 'bun:test'
import { UpdateIncidentUseCase } from '@/enterprise/incidents/application/use-cases/update-incident.use-case'
import { IncidentNotFoundError } from '@/enterprise/incidents/domain/errors/incident.errors'
import { INCIDENT_UPDATED_EVENT } from '@/enterprise/incidents/domain/events/incident.events'
import { createIncident, resetIncidentFactory } from '../../../../factories/incident.factory'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockIncidentRepository } from '../../../../mocks/incident.repository.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('UpdateIncidentUseCase', () => {
  let useCase: UpdateIncidentUseCase
  let mockRepo: ReturnType<typeof createMockIncidentRepository>
  let mockEventBus: ReturnType<typeof createMockEventBus>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetIncidentFactory()
    mockRepo = createMockIncidentRepository()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()
    useCase = new UpdateIncidentUseCase(mockRepo, mockUow, mockEventBus)
  })

  it('should update incident and publish event', async () => {
    const existing = createIncident({ id: 1 })
    const updated = createIncident({ id: 1, status: 'Concluida' })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setUpdateResult(updated)

    const result = await useCase.execute({
      incidentId: 1,
      data: { status: 'Concluida' },
      userId: 'user-1',
    })

    expect(result).toEqual(updated)
    expect(mockRepo.txFindById).toHaveBeenCalledTimes(1)
    expect(mockRepo.txUpdate).toHaveBeenCalledTimes(1)

    const events = mockEventBus._getPublishedEvents()
    expect(events).toHaveLength(1)
    expect(events[0].eventName).toBe(INCIDENT_UPDATED_EVENT)
  })

  it('should throw IncidentNotFoundError when incident does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(
      useCase.execute({
        incidentId: 999,
        data: { status: 'Concluida' },
        userId: 'user-1',
      })
    ).rejects.toThrow(IncidentNotFoundError)
  })

  it('should throw IncidentNotFoundError when update returns null', async () => {
    const existing = createIncident({ id: 1 })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setUpdateResult(null)

    await expect(
      useCase.execute({
        incidentId: 1,
        data: { status: 'Concluida' },
        userId: 'user-1',
      })
    ).rejects.toThrow(IncidentNotFoundError)
  })
})
