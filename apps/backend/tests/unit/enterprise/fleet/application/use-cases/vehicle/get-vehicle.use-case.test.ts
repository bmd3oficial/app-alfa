import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { GetVehicleUseCase } from '@/enterprise/fleet/application/use-cases/vehicle/get-vehicle.use-case'
import { VehicleNotFoundError } from '@/enterprise/fleet/domain/vehicle/errors/vehicle-not-found.error'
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

describe('GetVehicleUseCase (Unit)', () => {
  let useCase: GetVehicleUseCase
  let mockRepo: VehicleRepository

  beforeEach(() => {
    mockRepo = {
      findById: mock(async (id: string) => (id === 'v-1' ? makeVehicle() : null)),
    } as unknown as VehicleRepository

    useCase = new GetVehicleUseCase(mockRepo)
  })

  it('returns the vehicle when found', async () => {
    const result = await useCase.execute({ vehicleId: 'v-1' })

    expect(result.id).toBe('v-1')
    expect(result.plate).toBe('ABC-1234')
    expect(result.model).toBe('Volvo FH 540')
    expect(mockRepo.findById).toHaveBeenCalledWith('v-1')
  })

  it('throws VehicleNotFoundError when vehicle does not exist', async () => {
    await expect(useCase.execute({ vehicleId: 'non-existent' })).rejects.toBeInstanceOf(
      VehicleNotFoundError
    )
  })
})
