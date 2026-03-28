import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { GetVehicleByPlateUseCase } from '@/enterprise/fleet/application/use-cases/vehicle/get-vehicle-by-placa.use-case'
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

describe('GetVehicleByPlateUseCase (Unit)', () => {
  let useCase: GetVehicleByPlateUseCase
  let mockRepo: VehicleRepository

  beforeEach(() => {
    mockRepo = {
      findByPlate: mock(async (plate: string) => (plate === 'ABC-1234' ? makeVehicle() : null)),
    } as unknown as VehicleRepository

    useCase = new GetVehicleByPlateUseCase(mockRepo)
  })

  it('returns the vehicle when plate matches', async () => {
    const result = await useCase.execute({ plate: 'ABC-1234' })

    expect(result).not.toBeNull()
    expect(result!.plate).toBe('ABC-1234')
    expect(result!.model).toBe('Volvo FH 540')
    expect(mockRepo.findByPlate).toHaveBeenCalledWith('ABC-1234')
  })

  it('returns null when plate is not found', async () => {
    const result = await useCase.execute({ plate: 'ZZZ-9999' })

    expect(result).toBeNull()
  })
})
