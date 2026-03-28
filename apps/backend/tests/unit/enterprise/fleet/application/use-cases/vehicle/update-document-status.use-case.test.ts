import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { UpdateDocumentStatusUseCase } from '@/enterprise/fleet/application/use-cases/vehicle/update-document-status.use-case'
import { VehicleNotFoundError } from '@/enterprise/fleet/domain/vehicle/errors/vehicle-not-found.error'
import type { Vehicle } from '@/enterprise/fleet/domain/vehicle/vehicle.entity'
import type { VehicleRepository } from '@/enterprise/fleet/domain/vehicle/vehicle.repository'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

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

describe('UpdateDocumentStatusUseCase (Unit)', () => {
  let useCase: UpdateDocumentStatusUseCase
  let mockRepo: VehicleRepository
  let mockUow: UnitOfWork
  let mockEventBus: EventBus

  beforeEach(() => {
    mockRepo = {
      txFindById: mock(async (_ctx: any, id: string) => (id === 'v-1' ? makeVehicle() : null)),
      txUpdate: mock(async (_ctx: any, _id: string, data: any) =>
        makeVehicle({ ...data, updatedAt: new Date() })
      ),
    } as unknown as VehicleRepository

    mockUow = {
      transaction: mock(async (work: (ctx: any) => Promise<any>) => work({} as any)),
    } as UnitOfWork

    mockEventBus = {
      publish: mock(async () => {}),
      publishAll: mock(async () => {}),
      subscribe: mock(() => {}),
      unsubscribe: mock(() => {}),
    } as EventBus

    useCase = new UpdateDocumentStatusUseCase(mockUow, mockRepo, mockEventBus)
  })

  it('updates IPVA document status with future date', async () => {
    const futureDate = new Date()
    futureDate.setFullYear(futureDate.getFullYear() + 1)

    const result = await useCase.execute({
      vehicleId: 'v-1',
      documentType: 'ipva',
      validUntil: futureDate,
    })

    expect(result).toBeDefined()
    const updateCall = (mockRepo.txUpdate as ReturnType<typeof mock>).mock.calls[0]
    expect(updateCall[2].ipvaValidUntil).toEqual(futureDate)
    expect(updateCall[2].ipvaStatus).toBe('Em dia')
  })

  it('updates ANTT document status with past date', async () => {
    const pastDate = new Date('2020-01-01')

    await useCase.execute({
      vehicleId: 'v-1',
      documentType: 'antt',
      validUntil: pastDate,
    })

    const updateCall = (mockRepo.txUpdate as ReturnType<typeof mock>).mock.calls[0]
    expect(updateCall[2].anttValidUntil).toEqual(pastDate)
    expect(updateCall[2].anttStatus).toBe('Vencido')
  })

  it('updates tacografo document status with null date', async () => {
    await useCase.execute({
      vehicleId: 'v-1',
      documentType: 'tacografo',
      validUntil: null,
    })

    const updateCall = (mockRepo.txUpdate as ReturnType<typeof mock>).mock.calls[0]
    expect(updateCall[2].tachographValidUntil).toBeNull()
    expect(updateCall[2].tachographStatus).toBe('Não possui')
  })

  it('throws VehicleNotFoundError when vehicle does not exist', async () => {
    await expect(
      useCase.execute({
        vehicleId: 'non-existent',
        documentType: 'ipva',
        validUntil: new Date(),
      })
    ).rejects.toBeInstanceOf(VehicleNotFoundError)
  })

  it('publishes VehicleUpdatedEvent after update', async () => {
    const futureDate = new Date()
    futureDate.setFullYear(futureDate.getFullYear() + 1)

    await useCase.execute({
      vehicleId: 'v-1',
      documentType: 'ipva',
      validUntil: futureDate,
    })

    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
    const publishedEvent = (mockEventBus.publish as ReturnType<typeof mock>).mock.calls[0][0]
    expect(publishedEvent.eventName).toBe('vehicle.updated')
    expect(publishedEvent.payload.vehicleId).toBe('v-1')
  })

  it('executes within a transaction', async () => {
    await useCase.execute({
      vehicleId: 'v-1',
      documentType: 'ipva',
      validUntil: new Date(),
    })

    expect(mockUow.transaction).toHaveBeenCalledTimes(1)
  })
})
