import { mock } from 'bun:test'
import type { ListSystemLogsResult, SystemLog } from '@/system-logs/domain/system-log.entity'
import type { SystemLogRepository } from '@/system-logs/domain/system-log.repository'

/**
 * Creates a mock SystemLogRepository with controllable return values.
 */
export function createMockSystemLogRepository() {
  let findAllResult: ListSystemLogsResult = { logs: [], total: 0 }
  let countResult = 0
  let findByIdResult: SystemLog | null = null
  let modulesResult: string[] = []
  let actionsResult: string[] = []
  let createResult: SystemLog | null = null
  let deleteResult = false
  let deleteOlderThanResult = 0

  const mockRepo: SystemLogRepository & {
    _setFindAllResult: (result: ListSystemLogsResult) => void
    _setCountResult: (result: number) => void
    _setFindByIdResult: (result: SystemLog | null) => void
    _setModulesResult: (result: string[]) => void
    _setActionsResult: (result: string[]) => void
    _setCreateResult: (result: SystemLog) => void
    _setDeleteResult: (result: boolean) => void
    _setDeleteOlderThanResult: (result: number) => void
    _reset: () => void
  } = {
    findAll: mock(async () => findAllResult),
    count: mock(async () => countResult),
    findById: mock(async () => findByIdResult),
    getModules: mock(async () => modulesResult),
    getActions: mock(async () => actionsResult),
    create: mock(async () => createResult!),
    delete: mock(async () => deleteResult),
    deleteOlderThan: mock(async () => deleteOlderThanResult),

    _setFindAllResult: (result: ListSystemLogsResult) => {
      findAllResult = result
    },
    _setCountResult: (result: number) => {
      countResult = result
    },
    _setFindByIdResult: (result: SystemLog | null) => {
      findByIdResult = result
    },
    _setModulesResult: (result: string[]) => {
      modulesResult = result
    },
    _setActionsResult: (result: string[]) => {
      actionsResult = result
    },
    _setCreateResult: (result: SystemLog) => {
      createResult = result
    },
    _setDeleteResult: (result: boolean) => {
      deleteResult = result
    },
    _setDeleteOlderThanResult: (result: number) => {
      deleteOlderThanResult = result
    },
    _reset: () => {
      findAllResult = { logs: [], total: 0 }
      countResult = 0
      findByIdResult = null
      modulesResult = []
      actionsResult = []
      createResult = null
      deleteResult = false
      deleteOlderThanResult = 0
      ;(mockRepo.findAll as ReturnType<typeof mock>).mockClear()
      ;(mockRepo.count as ReturnType<typeof mock>).mockClear()
      ;(mockRepo.findById as ReturnType<typeof mock>).mockClear()
      ;(mockRepo.getModules as ReturnType<typeof mock>).mockClear()
      ;(mockRepo.getActions as ReturnType<typeof mock>).mockClear()
      ;(mockRepo.create as ReturnType<typeof mock>).mockClear()
      ;(mockRepo.delete as ReturnType<typeof mock>).mockClear()
      ;(mockRepo.deleteOlderThan as ReturnType<typeof mock>).mockClear()
    },
  }

  return mockRepo
}
