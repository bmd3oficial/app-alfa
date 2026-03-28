import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { DuplicateChassisError } from '../../../domain/implement/errors/duplicate-chassis.error'
import { DuplicatePlacaError } from '../../../domain/implement/errors/duplicate-placa.error'
import { createImplementCreatedEvent } from '../../../domain/implement/events/implement-created.event'
import type { CreateImplementData, Implement } from '../../../domain/implement/implement.entity'
import type { ImplementRepository } from '../../../domain/implement/implement.repository'
import { getAnttStatus } from '../../../domain/implement/value-objects/antt-status.vo'
import { getIpvaStatus } from '../../../domain/implement/value-objects/ipva-status.vo'

export class CreateImplementUseCase {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly implementRepository: ImplementRepository,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: CreateImplementData): Promise<Implement> {
    return await this.uow.transaction(async (ctx) => {
      // Validate chassis uniqueness
      const existingChassis = await this.implementRepository.txFindByChassis(ctx, input.chassis)
      if (existingChassis) {
        throw new DuplicateChassisError(input.chassis)
      }

      if (input.plate) {
        const existingPlate = await this.implementRepository.txFindByPlate(ctx, input.plate)
        if (existingPlate) {
          throw new DuplicatePlacaError(input.plate)
        }
      }

      // Auto-calculate document statuses
      const implementData: CreateImplementData = {
        ...input,
        ipvaStatus: getIpvaStatus(input.ipvaValidUntil ?? null),
        anttStatus: getAnttStatus(input.anttValidUntil ?? null),
      }

      // Create implement
      const implement = await this.implementRepository.txCreate(ctx, implementData)

      // Publish event
      await this.eventBus.publish(
        createImplementCreatedEvent({
          implementId: implement.id.toString(),
          chassi: implement.chassis,
          tipo: implement.type ?? null,
        })
      )

      return implement
    })
  }
}
