import { mock } from 'bun:test'
import type {
  Measurement,
  MeasurementWithRelations,
} from '@/enterprise/measurements/domain/measurement.entity'
import type {
  CreateMeasurementInput,
  ListMeasurementsOptions,
  MeasurementQueryOptions,
  MeasurementRepository,
  UniqueDriver,
  UniqueValue,
  UpdateMeasurementInput,
} from '@/enterprise/measurements/domain/measurement.repository'
import type { TransactionContext } from '@/shared/domain/unit-of-work'

export function createMockMeasurementRepository(): MeasurementRepository & {
  _reset: () => void
  _setFindByIdResult: (measurement: Measurement | null) => void
  _setFindByIdWithRelationsResult: (measurement: MeasurementWithRelations | null) => void
  _setFindAllResult: (measurements: Measurement[]) => void
  _setFindAllWithFiltersResult: (measurements: Measurement[]) => void
  _setCountResult: (count: number) => void
  _setFindByContractIdResult: (measurements: Measurement[]) => void
  _setFindByDriverIdResult: (measurements: Measurement[]) => void
  _setFindByUserIdResult: (measurements: Measurement[]) => void
  _setCreateResult: (measurement: Measurement) => void
  _setUpdateResult: (measurement: Measurement | null) => void
  _setDeleteResult: (success: boolean) => void
  _setFindUniqueDriversResult: (drivers: UniqueDriver[]) => void
  _setFindUniquePlatesResult: (plates: UniqueValue[]) => void
  _setFindUniqueClientsResult: (clients: UniqueValue[]) => void
  _setTxFindByIdResult: (measurement: Measurement | null) => void
  _setTxFindByIdResults: (measurements: Array<Measurement | null>) => void
  _setTxCreateResult: (measurement: Measurement) => void
  _setTxUpdateResult: (measurement: Measurement | null) => void
  _setTxDeleteResult: (success: boolean) => void
  _setTxDeleteManyResult: (ids: number[]) => void
} {
  let findByIdResult: Measurement | null = null
  let findByIdWithRelationsResult: MeasurementWithRelations | null = null
  let findAllResult: Measurement[] = []
  let findAllWithFiltersResult: Measurement[] = []
  let countResult = 0
  let findByContractIdResult: Measurement[] = []
  let findByDriverIdResult: Measurement[] = []
  let findByUserIdResult: Measurement[] = []
  let createResult: Measurement | null = null
  let updateResult: Measurement | null = null
  let deleteResult = false
  let findUniqueDriversResult: UniqueDriver[] = []
  let findUniquePlatesResult: UniqueValue[] = []
  let findUniqueClientsResult: UniqueValue[] = []
  let txFindByIdResult: Measurement | null = null
  let txFindByIdResults: Array<Measurement | null> = []
  let txFindByIdCallIndex = 0
  let txCreateResult: Measurement | null = null
  let txUpdateResult: Measurement | null = null
  let txDeleteResult = false
  let txDeleteManyResult: number[] = []

  const mockRepo: MeasurementRepository = {
    findById: mock(async (_id: number) => findByIdResult),
    findByIdWithRelations: mock(async (_id: number) => findByIdWithRelationsResult),
    findAll: mock(async (_options?: MeasurementQueryOptions) => findAllResult),
    findAllWithFilters: mock(
      async (_options?: ListMeasurementsOptions) => findAllWithFiltersResult
    ),
    count: mock(
      async (_options?: Omit<ListMeasurementsOptions, 'limit' | 'offset'>) => countResult
    ),
    findByContractId: mock(
      async (_contractId: number, _options?: MeasurementQueryOptions) => findByContractIdResult
    ),
    findByDriverId: mock(
      async (_driverId: number, _options?: MeasurementQueryOptions) => findByDriverIdResult
    ),
    findByUserId: mock(
      async (_userId: string, _options?: MeasurementQueryOptions) => findByUserIdResult
    ),

    // Write operations
    create: mock(async (_input: CreateMeasurementInput) => {
      if (!createResult) throw new Error('createResult not set in mock')
      return createResult
    }),
    update: mock(async (_id: number, _input: UpdateMeasurementInput) => updateResult),
    delete: mock(async (_id: number) => deleteResult),

    // Aggregation queries
    findUniqueDrivers: mock(async () => findUniqueDriversResult),
    findUniquePlates: mock(async () => findUniquePlatesResult),
    findUniqueClients: mock(async () => findUniqueClientsResult),

    // Transactional methods
    txFindById: mock(async (_ctx: TransactionContext, _id: number) => {
      // If sequential results are set, use them
      if (txFindByIdResults.length > 0) {
        const result = txFindByIdResults[txFindByIdCallIndex] ?? null
        txFindByIdCallIndex++
        return result
      }
      return txFindByIdResult
    }),
    txFindByIdWithRelations: mock(
      async (_ctx: TransactionContext, _id: number) => findByIdWithRelationsResult
    ),
    txCreate: mock(async (_ctx: TransactionContext, _input: CreateMeasurementInput) => {
      if (!txCreateResult) throw new Error('txCreateResult not set in mock')
      return txCreateResult
    }),
    txUpdate: mock(
      async (_ctx: TransactionContext, _id: number, _input: UpdateMeasurementInput) =>
        txUpdateResult
    ),
    txDelete: mock(async (_ctx: TransactionContext, _id: number) => txDeleteResult),
    txDeleteMany: mock(async (_ctx: TransactionContext, _ids: number[]) => txDeleteManyResult),
  }

  return {
    ...mockRepo,
    _reset: () => {
      findByIdResult = null
      findByIdWithRelationsResult = null
      findAllResult = []
      findAllWithFiltersResult = []
      countResult = 0
      findByContractIdResult = []
      findByDriverIdResult = []
      findByUserIdResult = []
      createResult = null
      updateResult = null
      deleteResult = false
      findUniqueDriversResult = []
      findUniquePlatesResult = []
      findUniqueClientsResult = []
      txFindByIdResult = null
      txFindByIdResults = []
      txFindByIdCallIndex = 0
      txCreateResult = null
      txUpdateResult = null
      txDeleteResult = false
      txDeleteManyResult = []

      Object.values(mockRepo).forEach((method) => {
        if (typeof method === 'function' && 'mockClear' in method) {
          ;(method as ReturnType<typeof mock>).mockClear()
        }
      })
    },
    _setFindByIdResult: (measurement: Measurement | null) => {
      findByIdResult = measurement
    },
    _setFindByIdWithRelationsResult: (measurement: MeasurementWithRelations | null) => {
      findByIdWithRelationsResult = measurement
    },
    _setFindAllResult: (measurements: Measurement[]) => {
      findAllResult = measurements
    },
    _setFindAllWithFiltersResult: (measurements: Measurement[]) => {
      findAllWithFiltersResult = measurements
    },
    _setCountResult: (count: number) => {
      countResult = count
    },
    _setFindByContractIdResult: (measurements: Measurement[]) => {
      findByContractIdResult = measurements
    },
    _setFindByDriverIdResult: (measurements: Measurement[]) => {
      findByDriverIdResult = measurements
    },
    _setFindByUserIdResult: (measurements: Measurement[]) => {
      findByUserIdResult = measurements
    },
    _setCreateResult: (measurement: Measurement) => {
      createResult = measurement
    },
    _setUpdateResult: (measurement: Measurement | null) => {
      updateResult = measurement
    },
    _setDeleteResult: (success: boolean) => {
      deleteResult = success
    },
    _setFindUniqueDriversResult: (drivers: UniqueDriver[]) => {
      findUniqueDriversResult = drivers
    },
    _setFindUniquePlatesResult: (plates: UniqueValue[]) => {
      findUniquePlatesResult = plates
    },
    _setFindUniqueClientsResult: (clients: UniqueValue[]) => {
      findUniqueClientsResult = clients
    },
    _setTxFindByIdResult: (measurement: Measurement | null) => {
      txFindByIdResult = measurement
    },
    _setTxFindByIdResults: (measurements: Array<Measurement | null>) => {
      txFindByIdResults = measurements
      txFindByIdCallIndex = 0
    },
    _setTxCreateResult: (measurement: Measurement) => {
      txCreateResult = measurement
    },
    _setTxUpdateResult: (measurement: Measurement | null) => {
      txUpdateResult = measurement
    },
    _setTxDeleteResult: (success: boolean) => {
      txDeleteResult = success
    },
    _setTxDeleteManyResult: (ids: number[]) => {
      txDeleteManyResult = ids
    },
  }
}
