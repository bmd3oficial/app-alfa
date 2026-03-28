import { beforeEach, describe, expect, it } from 'bun:test'
import { ListIncidentsUseCase } from '@/enterprise/incidents/application/use-cases/list-incidents.use-case'
import { createIncident, resetIncidentFactory } from '../../../../factories/incident.factory'
import { createMockIncidentRepository } from '../../../../mocks/incident.repository.mock'

describe('ListIncidentsUseCase', () => {
  let useCase: ListIncidentsUseCase
  let mockRepo: ReturnType<typeof createMockIncidentRepository>

  beforeEach(() => {
    resetIncidentFactory()
    mockRepo = createMockIncidentRepository()
    useCase = new ListIncidentsUseCase(mockRepo)
  })

  it('should return empty array when no incidents exist', async () => {
    mockRepo._setFindAllResult([])

    const result = await useCase.execute({})

    expect(result).toEqual([])
    expect(mockRepo.findAll).toHaveBeenCalledTimes(1)
  })

  it('should return all incidents', async () => {
    const incidents = [createIncident(), createIncident(), createIncident()]
    mockRepo._setFindAllResult(incidents)

    const result = await useCase.execute({})

    expect(result).toHaveLength(3)
    expect(mockRepo.findAll).toHaveBeenCalledTimes(1)
  })

  it('should pass search, limit, and offset to repository', async () => {
    mockRepo._setFindAllResult([])

    await useCase.execute({ search: 'acidente', limit: 10, offset: 5 })

    expect(mockRepo.findAll).toHaveBeenCalledWith({
      search: 'acidente',
      limit: 10,
      offset: 5,
    })
  })
})
