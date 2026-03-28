import { beforeEach, describe, expect, it } from 'bun:test'
import { GetIncidentUseCase } from '@/enterprise/incidents/application/use-cases/get-incident.use-case'
import { IncidentNotFoundError } from '@/enterprise/incidents/domain/errors/incident.errors'
import { createIncident, resetIncidentFactory } from '../../../../factories/incident.factory'
import { createMockIncidentRepository } from '../../../../mocks/incident.repository.mock'

describe('GetIncidentUseCase', () => {
  let useCase: GetIncidentUseCase
  let mockRepo: ReturnType<typeof createMockIncidentRepository>

  beforeEach(() => {
    resetIncidentFactory()
    mockRepo = createMockIncidentRepository()
    useCase = new GetIncidentUseCase(mockRepo)
  })

  it('should return incident when it exists', async () => {
    const expected = createIncident({ id: 1 })
    mockRepo._setFindByIdResult(expected)

    const result = await useCase.execute({ incidentId: 1 })

    expect(result).toEqual(expected)
    expect(mockRepo.findById).toHaveBeenCalledTimes(1)
    expect(mockRepo.findById).toHaveBeenCalledWith(1)
  })

  it('should throw IncidentNotFoundError when incident does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ incidentId: 999 })).rejects.toThrow(IncidentNotFoundError)
    expect(mockRepo.findById).toHaveBeenCalledTimes(1)
  })

  it('should include incident ID in error message', async () => {
    mockRepo._setFindByIdResult(null)

    try {
      await useCase.execute({ incidentId: 42 })
      expect(true).toBe(false)
    } catch (error) {
      expect(error).toBeInstanceOf(IncidentNotFoundError)
      expect((error as IncidentNotFoundError).message).toContain('42')
    }
  })
})
