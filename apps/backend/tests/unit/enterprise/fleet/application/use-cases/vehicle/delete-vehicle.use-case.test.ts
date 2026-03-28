import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { DeleteVehicleUseCase } from '@/enterprise/fleet/application/use-cases/vehicle/delete-vehicle.use-case'
import { VehicleNotFoundError } from '@/enterprise/fleet/domain/vehicle/errors/vehicle-not-found.error'
import type { Vehicle } from '@/enterprise/fleet/domain/vehicle/vehicle.entity'
import type { VehicleRepository } from '@/enterprise/fleet/domain/vehicle/vehicle.repository'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

describe('DeleteVehicleUseCase (Unit)', () => {
  let useCase: DeleteVehicleUseCase
  let mockRepo: VehicleRepository
  let mockUow: UnitOfWork
  let mockEventBus: EventBus

  const mockVehicle: Vehicle = {
    id: '1',
    plate: 'ABC-1234',
    chassis: 'CHASSIS123',
    type: 'Caminhão',
    model: 'Volvo FH 540',
    manufactureYear: 2020,
    modelYear: 2021,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  beforeEach(() => {
    mockRepo = {
      txFindById: mock(async () => mockVehicle),
      txDelete: mock(async () => {}),
    } as unknown as VehicleRepository

    mockUow = {
      transaction: mock(async (work: (ctx: any) => Promise<any>) => work({} as any)),
    } as UnitOfWork

    mockEventBus = {
      publish: mock(async () => {}),
    } as EventBus

    useCase = new DeleteVehicleUseCase(mockUow, mockRepo, mockEventBus)
  })

  it('should soft delete vehicle successfully', async () => {
    await useCase.execute({ vehicleId: '1' })

    expect(mockRepo.txFindById).toHaveBeenCalledWith(expect.anything(), '1')
    expect(mockRepo.txDelete).toHaveBeenCalledWith(expect.anything(), '1')
    expect(mockEventBus.publish).toHaveBeenCalled()
  })

  it('should throw VehicleNotFoundError if vehicle does not exist', async () => {
    mockRepo.txFindById = mock(async () => null)

    await expect(useCase.execute({ vehicleId: '999' })).rejects.toThrow(VehicleNotFoundError)
  })

  it('should publish VehicleDeletedEvent with placa and deletedAt', async () => {
    await useCase.execute({ vehicleId: '1' })

    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
    const publishedEvent = (mockEventBus.publish as ReturnType<typeof mock>).mock.calls[0][0]
    expect(publishedEvent.eventName).toBe('vehicle.deleted')
    expect(publishedEvent.payload.vehicleId).toBe('1')
    expect(publishedEvent.payload.placa).toBe('ABC-1234')
    expect(publishedEvent.payload.deletedAt).toBeInstanceOf(Date)
  })

  it('should execute within transaction', async () => {
    await useCase.execute({ vehicleId: '1' })

    expect(mockUow.transaction).toHaveBeenCalledTimes(1)
  })
})
