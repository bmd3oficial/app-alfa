import { mock } from 'bun:test'
import type { CostCenter } from '@/enterprise/finance/domain/account.entity'
import type {
  CostCenterRepository,
  CreateCostCenterInput,
  UpdateCostCenterInput,
} from '@/enterprise/finance/domain/account.repository'

export function createMockCostCenterRepository(): CostCenterRepository & {
  _reset: () => void
  _setFindByIdResult: (result: CostCenter | null) => void
  _setFindByCodeResult: (result: CostCenter | null) => void
  _setFindAllResult: (result: CostCenter[]) => void
  _setCreateResult: (result: CostCenter) => void
  _setUpdateResult: (result: CostCenter | null) => void
  _setDeleteResult: (result: boolean) => void
} {
  let findByIdResult: CostCenter | null = null
  let findByCodeResult: CostCenter | null = null
  let findAllResult: CostCenter[] = []
  let createResult: CostCenter | null = null
  let updateResult: CostCenter | null = null
  let deleteResult = false

  const mockRepo: CostCenterRepository = {
    findById: mock(async (_id: number): Promise<CostCenter | null> => findByIdResult),
    findByCode: mock(async (_code: string): Promise<CostCenter | null> => findByCodeResult),
    findAll: mock(
      async (_options?: {
        activeOnly?: boolean
        skip?: number
        limit?: number
      }): Promise<CostCenter[]> => findAllResult
    ),
    create: mock(async (_input: CreateCostCenterInput): Promise<CostCenter> => createResult!),
    update: mock(
      async (_id: number, _input: UpdateCostCenterInput): Promise<CostCenter | null> => updateResult
    ),
    delete: mock(async (_id: number): Promise<boolean> => deleteResult),
  }

  return {
    ...mockRepo,
    _reset: () => {
      findByIdResult = null
      findByCodeResult = null
      findAllResult = []
      createResult = null
      updateResult = null
      deleteResult = false
      for (const fn of Object.values(mockRepo)) {
        if (typeof fn === 'function') {
          ;(fn as ReturnType<typeof mock>).mockClear()
        }
      }
    },
    _setFindByIdResult: (result: CostCenter | null) => {
      findByIdResult = result
    },
    _setFindByCodeResult: (result: CostCenter | null) => {
      findByCodeResult = result
    },
    _setFindAllResult: (result: CostCenter[]) => {
      findAllResult = result
    },
    _setCreateResult: (result: CostCenter) => {
      createResult = result
    },
    _setUpdateResult: (result: CostCenter | null) => {
      updateResult = result
    },
    _setDeleteResult: (result: boolean) => {
      deleteResult = result
    },
  }
}
