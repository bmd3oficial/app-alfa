import { mock } from 'bun:test'
import type {
  CreateIncidentInput,
  Incident,
  UpdateIncidentInput,
} from '@/enterprise/incidents/domain/incident.entity'
import type {
  IncidentRepository,
  ListIncidentsOptions,
} from '@/enterprise/incidents/domain/incident.repository'
import type { TransactionContext } from '@/shared/domain/unit-of-work'

export function createMockIncidentRepository(): IncidentRepository & {
  _reset: () => void
  _setFindByIdResult: (result: Incident | null) => void
  _setFindAllResult: (result: Incident[]) => void
  _setCreateResult: (result: Incident) => void
  _setUpdateResult: (result: Incident | null) => void
  _setDeleteResult: (result: boolean) => void
  _setDeleteByIdsResult: (result: number) => void
} {
  let findByIdResult: Incident | null = null
  let findAllResult: Incident[] = []
  let createResult: Incident | null = null
  let updateResult: Incident | null = null
  let deleteResult = false
  let deleteByIdsResult = 0

  const mockRepo: IncidentRepository = {
    findById: mock(async (_id: number): Promise<Incident | null> => findByIdResult),
    findAll: mock(async (_options?: ListIncidentsOptions): Promise<Incident[]> => findAllResult),
    create: mock(async (_input: CreateIncidentInput): Promise<Incident> => createResult!),
    update: mock(
      async (_id: number, _input: UpdateIncidentInput): Promise<Incident | null> => updateResult
    ),
    delete: mock(async (_id: number): Promise<boolean> => deleteResult),
    deleteByIds: mock(async (_ids: number[]): Promise<number> => deleteByIdsResult),

    txFindById: mock(
      async (_ctx: TransactionContext, _id: number): Promise<Incident | null> => findByIdResult
    ),
    txCreate: mock(
      async (_ctx: TransactionContext, _input: CreateIncidentInput): Promise<Incident> =>
        createResult!
    ),
    txUpdate: mock(
      async (
        _ctx: TransactionContext,
        _id: number,
        _input: UpdateIncidentInput
      ): Promise<Incident | null> => updateResult
    ),
    txDelete: mock(async (_ctx: TransactionContext, _id: number): Promise<boolean> => deleteResult),
    txDeleteByIds: mock(
      async (_ctx: TransactionContext, _ids: number[]): Promise<number> => deleteByIdsResult
    ),
  }

  return {
    ...mockRepo,
    _reset: () => {
      findByIdResult = null
      findAllResult = []
      createResult = null
      updateResult = null
      deleteResult = false
      deleteByIdsResult = 0
      for (const fn of Object.values(mockRepo)) {
        if (typeof fn === 'function') {
          ;(fn as ReturnType<typeof mock>).mockClear()
        }
      }
    },
    _setFindByIdResult: (result: Incident | null) => {
      findByIdResult = result
    },
    _setFindAllResult: (result: Incident[]) => {
      findAllResult = result
    },
    _setCreateResult: (result: Incident) => {
      createResult = result
    },
    _setUpdateResult: (result: Incident | null) => {
      updateResult = result
    },
    _setDeleteResult: (result: boolean) => {
      deleteResult = result
    },
    _setDeleteByIdsResult: (result: number) => {
      deleteByIdsResult = result
    },
  }
}
