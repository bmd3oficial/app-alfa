import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { GetExpiringDocumentsUseCase } from '@/enterprise/fleet/application/use-cases/vehicle/get-expiring-documents.use-case'
import type { Vehicle } from '@/enterprise/fleet/domain/vehicle/vehicle.entity'
import type {
  VehicleRepository,
  VehicleWithExpiringDoc,
} from '@/enterprise/fleet/domain/vehicle/vehicle.repository'

const makeVehicle = (overrides?: Partial<Vehicle>): Vehicle => ({
  id: 'v-1',
  plate: 'ABC-1234',
  chassis: 'CHASSIS123',
  type: 'Caminhão',
  category: 'Pesado',
  model: 'Volvo FH 540',
  manufactureYear: 2020,
  modelYear: 2021,
  ipvaStatus: 'Em dia',
  ipvaValidUntil: new Date('2026-12-31'),
  anttStatus: 'Em dia',
  anttValidUntil: new Date('2026-12-31'),
  tachographStatus: 'Em dia',
  tachographValidUntil: new Date('2026-12-31'),
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
})

const makeExpiringDoc = (overrides?: Partial<VehicleWithExpiringDoc>): VehicleWithExpiringDoc => ({
  vehicle: makeVehicle(),
  documentType: 'ipva',
  validUntil: new Date('2026-03-01'),
  daysUntilExpiration: 15,
  ...overrides,
})

describe('GetExpiringDocumentsUseCase (Unit)', () => {
  let useCase: GetExpiringDocumentsUseCase
  let mockRepo: VehicleRepository

  beforeEach(() => {
    mockRepo = {
      findExpiringDocuments: mock(async () => [
        makeExpiringDoc({ daysUntilExpiration: 10 }),
        makeExpiringDoc({
          vehicle: makeVehicle({ id: 'v-2', plate: 'DEF-5678' }),
          documentType: 'antt',
          daysUntilExpiration: 25,
        }),
      ]),
    } as unknown as VehicleRepository

    useCase = new GetExpiringDocumentsUseCase(mockRepo)
  })

  it('returns vehicles with expiring documents', async () => {
    const result = await useCase.execute({ daysUntilExpiration: 30 })

    expect(result).toHaveLength(2)
    expect(result[0].documentType).toBe('ipva')
    expect(result[0].daysUntilExpiration).toBe(10)
    expect(result[1].documentType).toBe('antt')
    expect(mockRepo.findExpiringDocuments).toHaveBeenCalledWith(30)
  })

  it('returns empty list when no documents expiring', async () => {
    mockRepo.findExpiringDocuments = mock(async () => [])

    const result = await useCase.execute({ daysUntilExpiration: 30 })

    expect(result).toHaveLength(0)
  })
})
