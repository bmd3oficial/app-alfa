import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { UpdateVehicleUseCase } from '@/enterprise/fleet/application/use-cases/vehicle/update-vehicle.use-case'
import { DuplicatePlacaError } from '@/enterprise/fleet/domain/vehicle/errors/duplicate-placa.error'
import { VehicleNotFoundError } from '@/enterprise/fleet/domain/vehicle/errors/vehicle-not-found.error'
import type { UpdateVehicleData, Vehicle } from '@/enterprise/fleet/domain/vehicle/vehicle.entity'
import type { VehicleRepository } from '@/enterprise/fleet/domain/vehicle/vehicle.repository'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

describe('UpdateVehicleUseCase (Unit)', () => {
  let useCase: UpdateVehicleUseCase
  let mockRepo: VehicleRepository
  let mockUow: UnitOfWork
  let mockEventBus: EventBus

  const mockExistingVehicle: Vehicle = {
    id: '1',
    plate: 'ABC-1234',
    chassis: 'CHASSIS123',
    type: 'Caminhão',
    category: 'Pesado',
    model: 'Volvo FH 540',
    manufactureYear: 2020,
    modelYear: 2021,
    ipvaStatus: 'Em dia',
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  beforeEach(() => {
    mockRepo = {
      txFindById: mock(async () => mockExistingVehicle),
      txFindByPlate: mock(async () => null),
      txUpdate: mock(async () => ({ ...mockExistingVehicle, type: 'Caminhonete' })),
    } as unknown as VehicleRepository

    mockUow = {
      transaction: mock(async (work: (ctx: any) => Promise<any>) => work({} as any)),
    } as UnitOfWork

    mockEventBus = {
      publish: mock(async () => {}),
    } as EventBus

    useCase = new UpdateVehicleUseCase(mockUow, mockRepo, mockEventBus)
  })

  it('should update vehicle successfully', async () => {
    const updateData: UpdateVehicleData = {
      type: 'Caminhonete',
      manufactureYear: 2022,
    }

    const result = await useCase.execute({
      vehicleId: '1',
      data: updateData,
    })

    expect(result).toBeDefined()
    expect(mockRepo.txFindById).toHaveBeenCalledWith(expect.anything(), '1')
    expect(mockRepo.txUpdate).toHaveBeenCalled()
    expect(mockEventBus.publish).toHaveBeenCalled()
  })

  it('should throw VehicleNotFoundError if vehicle does not exist', async () => {
    mockRepo.txFindById = mock(async () => null)

    await expect(
      useCase.execute({
        vehicleId: '999',
        data: { type: 'Van' },
      })
    ).rejects.toThrow(VehicleNotFoundError)
  })

  it('should throw DuplicatePlacaError if new plate already exists', async () => {
    const anotherVehicle: Vehicle = { ...mockExistingVehicle, id: '2', plate: 'XYZ-9999' }
    mockRepo.txFindByPlate = mock(async () => anotherVehicle)

    await expect(
      useCase.execute({
        vehicleId: '1',
        data: { plate: 'XYZ-9999' },
      })
    ).rejects.toThrow(DuplicatePlacaError)
  })

  it('should not check for duplicate plate if plate is not being changed', async () => {
    await useCase.execute({
      vehicleId: '1',
      data: { type: 'Caminhonete' },
    })

    expect(mockRepo.txFindByPlate).not.toHaveBeenCalled()
  })

  it('should allow updating plate to same value', async () => {
    await useCase.execute({
      vehicleId: '1',
      data: { plate: 'ABC-1234' }, // Same plate
    })

    expect(mockRepo.txFindByPlate).not.toHaveBeenCalled()
  })

  it('should recalculate document status when validUntil is updated', async () => {
    const expiredDate = new Date('2020-01-01')

    await useCase.execute({
      vehicleId: '1',
      data: { ipvaValidUntil: expiredDate },
    })

    const updateCall = (mockRepo.txUpdate as ReturnType<typeof mock>).mock.calls[0]
    expect(updateCall[2].ipvaStatus).toBe('Vencido')
  })

  it('should publish VehicleUpdatedEvent after update', async () => {
    await useCase.execute({
      vehicleId: '1',
      data: { type: 'Van', manufactureYear: 2023 },
    })

    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
    const publishedEvent = (mockEventBus.publish as ReturnType<typeof mock>).mock.calls[0][0]
    expect(publishedEvent.eventName).toBe('vehicle.updated')
  })
})
