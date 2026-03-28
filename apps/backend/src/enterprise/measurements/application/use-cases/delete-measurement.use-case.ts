import type { ContractQuantityService } from '@/enterprise/contracts/domain/services/contract-quantity.service'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { MeasurementNotFoundError } from '../../domain/errors/measurement.errors'
import { createMeasurementDeletedEvent } from '../../domain/events/measurement.events'
import type { MeasurementRepository } from '../../domain/measurement.repository'

/**
 * Input for deleting a measurement.
 */
export interface DeleteMeasurementInput {
  measurementId: number
  userId: string // User performing the deletion
}

/**
 * Use case for deleting a measurement.
 *
 * Business rules:
 * - Measurement must exist
 * - All attachments are deleted (cascade via DB)
 * - Contract consumed_quantity is updated
 * - MeasurementDeleted event is published
 */
export class DeleteMeasurementUseCase {
  constructor(
    private readonly measurementRepository: MeasurementRepository,
    private readonly contractQuantityService: ContractQuantityService,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: DeleteMeasurementInput): Promise<void> {
    return this.uow.transaction(async (ctx) => {
      // 1. Get existing measurement
      const existingMeasurement = await this.measurementRepository.txFindById(
        ctx,
        input.measurementId
      )

      if (!existingMeasurement) {
        throw new MeasurementNotFoundError(input.measurementId)
      }

      // Store contract ID and amount for event before deletion
      const contractId = existingMeasurement.contractId
      const amountToPay = existingMeasurement.amountToPay

      // 2. Delete the measurement (attachments cascade via DB)
      const deleted = await this.measurementRepository.txDelete(ctx, input.measurementId)

      if (!deleted) {
        throw new MeasurementNotFoundError(input.measurementId)
      }

      // 3. Update contract consumed quantity if there was a contract
      if (contractId) {
        await this.contractQuantityService.txRecalculate(ctx, contractId)
      }

      // 4. Publish domain event
      const event = createMeasurementDeletedEvent({
        measurementId: input.measurementId,
        contractId,
        userId: input.userId,
        amountToPay,
      })
      await this.eventBus.publish(event)
    })
  }
}
