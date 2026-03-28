import { beforeEach, describe, expect, it } from 'bun:test'
import { DeleteIncidentUseCase } from '@/enterprise/incidents/application/use-cases/delete-incident.use-case'
import { IncidentNotFoundError } from '@/enterprise/incidents/domain/errors/incident.errors'
import { INCIDENT_DELETED_EVENT } from '@/enterprise/incidents/domain/events/incident.events'
import { createIncident, resetIncidentFactory } from '../../../../factories/incident.factory'
import { createMockEventBus } from '../../../../mocks/event-bus.mock'
import { createMockIncidentRepository } from '../../../../mocks/incident.repository.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('DeleteIncidentUseCase', () => {
  let useCase: DeleteIncidentUseCase
  let mockRepo: ReturnType<typeof createMockIncidentRepository>
  let mockEventBus: ReturnType<typeof createMockEventBus>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetIncidentFactory()
    mockRepo = createMockIncidentRepository()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()
    useCase = new DeleteIncidentUseCase(mockRepo, mockUow, mockEventBus)
  })

  it('should delete incident and publish event', async () => {
    const existing = createIncident({ id: 1 })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setDeleteResult(true)

    const result = await useCase.execute({ incidentId: 1, userId: 'user-1' })

    expect(result).toEqual({ success: true })
    expect(mockRepo.txFindById).toHaveBeenCalledTimes(1)
    expect(mockRepo.txDelete).toHaveBeenCalledTimes(1)

    const events = mockEventBus._getPublishedEvents()
    expect(events).toHaveLength(1)
    expect(events[0].eventName).toBe(INCIDENT_DELETED_EVENT)
  })

  it('should throw IncidentNotFoundError when incident does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ incidentId: 999, userId: 'user-1' })).rejects.toThrow(
      IncidentNotFoundError
    )
  })

  it('should throw IncidentNotFoundError when delete fails', async () => {
    const existing = createIncident({ id: 1 })
    mockRepo._setFindByIdResult(existing)
    mockRepo._setDeleteResult(false)

    await expect(useCase.execute({ incidentId: 1, userId: 'user-1' })).rejects.toThrow(
      IncidentNotFoundError
    )
  })
})
