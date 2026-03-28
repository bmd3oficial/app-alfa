import { beforeEach, describe, expect, it } from 'bun:test'
import { BulkDeleteIncidentsUseCase } from '@/enterprise/incidents/application/use-cases/bulk-delete-incidents.use-case'
import { resetIncidentFactory } from '../../../../factories/incident.factory'
import { createMockIncidentRepository } from '../../../../mocks/incident.repository.mock'
import { createMockUnitOfWork } from '../../../../mocks/unit-of-work.mock'

describe('BulkDeleteIncidentsUseCase', () => {
  let useCase: BulkDeleteIncidentsUseCase
  let mockRepo: ReturnType<typeof createMockIncidentRepository>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetIncidentFactory()
    mockRepo = createMockIncidentRepository()
    mockUow = createMockUnitOfWork()
    useCase = new BulkDeleteIncidentsUseCase(mockRepo, mockUow)
  })

  it('should delete all specified incidents', async () => {
    mockRepo._setDeleteByIdsResult(3)

    const result = await useCase.execute({ incidentIds: [1, 2, 3] })

    expect(result).toEqual({ deletedCount: 3 })
    expect(mockRepo.txDeleteByIds).toHaveBeenCalledTimes(1)
  })

  it('should throw error when not all incidents were deleted', async () => {
    mockRepo._setDeleteByIdsResult(2)

    await expect(useCase.execute({ incidentIds: [1, 2, 3] })).rejects.toThrow(
      'Expected to delete 3 incidents, but only deleted 2'
    )
  })

  it('should handle empty array', async () => {
    mockRepo._setDeleteByIdsResult(0)

    const result = await useCase.execute({ incidentIds: [] })

    expect(result).toEqual({ deletedCount: 0 })
  })
})
