import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { CreateVehicleUseCase } from '@/enterprise/fleet/application/use-cases/vehicle/create-vehicle.use-case'
import { DuplicatePlacaError } from '@/enterprise/fleet/domain/vehicle/errors/duplicate-placa.error'
import type { CreateVehicleData, Vehicle } from '@/enterprise/fleet/domain/vehicle/vehicle.entity'
import type { VehicleRepository } from '@/enterprise/fleet/domain/vehicle/vehicle.repository'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

describe('CreateVehicleUseCase (Unit)', () => {
  let useCase: CreateVehicleUseCase
  let mockRepo: VehicleRepository
  let mockUow: UnitOfWork
  let mockEventBus: EventBus

  const mockVehicle: Vehicle = {
    id: '1',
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
  }

  beforeEach(() => {
    mockRepo = {
      txFindByPlate: mock(async () => null),
      txCreate: mock(async (ctx: any, input: CreateVehicleData) => ({
        ...mockVehicle,
        plate: input.plate,
        chassis: input.chassis,
        type: input.type,
        model: input.model,
        manufactureYear: input.manufactureYear,
        modelYear: input.modelYear || mockVehicle.modelYear,
      })),
    } as unknown as VehicleRepository

    mockUow = {
      transaction: mock(async (work: (ctx: any) => Promise<any>) => work({} as any)),
    } as UnitOfWork

    mockEventBus = {
      publish: mock(async () => {}),
    } as EventBus

    useCase = new CreateVehicleUseCase(mockUow, mockRepo, mockEventBus)
  })

  it('should create vehicle successfully', async () => {
    const input: CreateVehicleData = {
      plate: 'ABC-1234',
      chassis: 'CHASSIS123',
      type: 'Caminhão',
      category: 'Pesado',
      model: 'Volvo FH 540',
      manufactureYear: 2020,
      modelYear: 2021,
    }

    const result = await useCase.execute(input)

    expect(result).toEqual(mockVehicle)
    expect(mockRepo.txFindByPlate).toHaveBeenCalledWith(expect.anything(), 'ABC-1234')
    expect(mockRepo.txCreate).toHaveBeenCalled()
    expect(mockEventBus.publish).toHaveBeenCalled()
  })

  it('should throw DuplicatePlacaError if plate already exists', async () => {
    mockRepo.txFindByPlate = mock(async () => mockVehicle)

    const input: CreateVehicleData = {
      plate: 'ABC-1234',
      chassis: 'CHASSIS456',
      type: 'Caminhão',
      model: 'Scania R450',
      manufactureYear: 2022,
      modelYear: 2023,
    }

    await expect(useCase.execute(input)).rejects.toThrow(DuplicatePlacaError)
  })

  it('should auto-calculate document status from validUntil dates', async () => {
    const futureDate = new Date()
    futureDate.setDate(futureDate.getDate() + 30)

    const input: CreateVehicleData = {
      plate: 'XYZ-9999',
      chassis: 'CHASSIS789',
      type: 'Van',
      model: 'Sprinter',
      manufactureYear: 2021,
      modelYear: 2022,
      ipvaValidUntil: futureDate, // Should be 'Em dia'
    }

    await useCase.execute(input)

    // Verify that txCreate was called with auto-calculated status
    const createCall = (mockRepo.txCreate as ReturnType<typeof mock>).mock.calls[0]
    expect(createCall[1].ipvaStatus).toBe('Em dia')
  })

  it('should set status to "Não possui" when validUntil is null', async () => {
    const input: CreateVehicleData = {
      plate: 'DEF-5678',
      chassis: 'CHASSIS999',
      type: 'Caminhão',
      model: 'Mercedes Actros',
      manufactureYear: 2019,
      modelYear: 2020,
      ipvaValidUntil: null, // No IPVA
    }

    await useCase.execute(input)

    const createCall = (mockRepo.txCreate as ReturnType<typeof mock>).mock.calls[0]
    expect(createCall[1].ipvaStatus).toBe('Não possui')
  })

  it('should publish VehicleCreatedEvent after creation', async () => {
    const input: CreateVehicleData = {
      plate: 'GHI-1111',
      chassis: 'CHASSIS111',
      type: 'Caminhonete',
      model: 'Hilux',
      manufactureYear: 2023,
      modelYear: 2024,
    }

    await useCase.execute(input)

    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
    const publishedEvent = (mockEventBus.publish as ReturnType<typeof mock>).mock.calls[0][0]
    expect(publishedEvent.eventName).toBe('vehicle.created')
    expect(publishedEvent.payload.placa).toBe('GHI-1111')
  })
})
