import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { ListVehiclesUseCase } from '@/enterprise/fleet/application/use-cases/vehicle/list-vehicles.use-case'
import type { Vehicle } from '@/enterprise/fleet/domain/vehicle/vehicle.entity'
import type { VehicleRepository } from '@/enterprise/fleet/domain/vehicle/vehicle.repository'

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

describe('ListVehiclesUseCase (Unit)', () => {
  let useCase: ListVehiclesUseCase
  let mockRepo: VehicleRepository

  beforeEach(() => {
    mockRepo = {
      findMany: mock(async () => [
        makeVehicle({ id: 'v-1' }),
        makeVehicle({ id: 'v-2', plate: 'DEF-5678', model: 'Scania R450' }),
      ]),
    } as unknown as VehicleRepository

    useCase = new ListVehiclesUseCase(mockRepo)
  })

  it('returns all vehicles', async () => {
    const result = await useCase.execute()

    expect(result).toHaveLength(2)
    expect(result[0].id).toBe('v-1')
    expect(result[1].plate).toBe('DEF-5678')
  })

  it('passes filters to repository', async () => {
    const filters = { type: 'Caminhão', ipvaStatus: 'Em dia' as const, limit: 10 }

    await useCase.execute(filters)

    expect(mockRepo.findMany).toHaveBeenCalledWith(filters)
  })

  it('returns empty list when no vehicles found', async () => {
    mockRepo.findMany = mock(async () => [])

    const result = await useCase.execute()

    expect(result).toHaveLength(0)
  })

  it('passes undefined filters gracefully', async () => {
    await useCase.execute(undefined)

    expect(mockRepo.findMany).toHaveBeenCalledWith(undefined)
  })
})
