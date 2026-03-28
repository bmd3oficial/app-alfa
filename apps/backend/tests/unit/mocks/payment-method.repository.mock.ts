import { mock } from 'bun:test'
import type { PaymentMethod } from '@/enterprise/finance/domain/account.entity'
import type {
  CreatePaymentMethodInput,
  PaymentMethodRepository,
  UpdatePaymentMethodInput,
} from '@/enterprise/finance/domain/account.repository'

export function createMockPaymentMethodRepository(): PaymentMethodRepository & {
  _reset: () => void
  _setFindByIdResult: (result: PaymentMethod | null) => void
  _setFindAllResult: (result: PaymentMethod[]) => void
  _setCreateResult: (result: PaymentMethod) => void
  _setUpdateResult: (result: PaymentMethod | null) => void
  _setDeleteResult: (result: boolean) => void
} {
  let findByIdResult: PaymentMethod | null = null
  let findAllResult: PaymentMethod[] = []
  let createResult: PaymentMethod | null = null
  let updateResult: PaymentMethod | null = null
  let deleteResult = false

  const mockRepo: PaymentMethodRepository = {
    findById: mock(async (_id: number): Promise<PaymentMethod | null> => findByIdResult),
    findAll: mock(
      async (_options?: {
        activeOnly?: boolean
        skip?: number
        limit?: number
      }): Promise<PaymentMethod[]> => findAllResult
    ),
    create: mock(async (_input: CreatePaymentMethodInput): Promise<PaymentMethod> => createResult!),
    update: mock(
      async (_id: number, _input: UpdatePaymentMethodInput): Promise<PaymentMethod | null> =>
        updateResult
    ),
    delete: mock(async (_id: number): Promise<boolean> => deleteResult),
  }

  return {
    ...mockRepo,
    _reset: () => {
      findByIdResult = null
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
    _setFindByIdResult: (result: PaymentMethod | null) => {
      findByIdResult = result
    },
    _setFindAllResult: (result: PaymentMethod[]) => {
      findAllResult = result
    },
    _setCreateResult: (result: PaymentMethod) => {
      createResult = result
    },
    _setUpdateResult: (result: PaymentMethod | null) => {
      updateResult = result
    },
    _setDeleteResult: (result: boolean) => {
      deleteResult = result
    },
  }
}
