import type { ContractQuantityService } from '@/enterprise/contracts/domain/services/contract-quantity.service'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { ValidationError } from '@/shared/errors/domain-error'
import { createMeasurementDeletedEvent } from '../../domain/events/measurement.events'
import type { MeasurementRepository } from '../../domain/measurement.repository'

/**
 * Input for bulk deleting measurements.
 */
export interface BulkDeleteMeasurementsInput {
  measurementIds: number[]
  userId: string // User performing the deletion
}

/**
 * Result of bulk deletion.
 */
export interface BulkDeleteMeasurementsResult {
  deletedIds: number[]
  deletedCount: number
}

/**
 * Use case for bulk deleting measurements.
 *
 * Business rules:
 * - At least one measurement ID must be provided
 * - Maximum 100 measurements can be deleted at once
 * - All operations happen in a single transaction
 * - All affected contracts are recalculated
 * - MeasurementDeleted events are published for each deleted measurement
 */
export class BulkDeleteMeasurementsUseCase {
  private readonly MAX_BULK_DELETE = 100

  constructor(
    private readonly measurementRepository: MeasurementRepository,
    private readonly contractQuantityService: ContractQuantityService,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: BulkDeleteMeasurementsInput): Promise<BulkDeleteMeasurementsResult> {
    // Validation
    if (!input.measurementIds || input.measurementIds.length === 0) {
      throw new ValidationError('At least one measurement ID is required', 'measurementIds')
    }

    if (input.measurementIds.length > this.MAX_BULK_DELETE) {
      throw new ValidationError(
        `Maximum ${this.MAX_BULK_DELETE} measurements can be deleted at once`,
        'measurementIds'
      )
    }

    return this.uow.transaction(async (ctx) => {
      // 1. Get existing measurements to know their contract IDs and amounts
      const measurementsToDelete = await Promise.all(
        input.measurementIds.map((id) => this.measurementRepository.txFindById(ctx, id))
      )

      // Filter out non-existent measurements
      const existingMeasurements = measurementsToDelete.filter(
        (m): m is NonNullable<typeof m> => m !== null
      )

      if (existingMeasurements.length === 0) {
        return { deletedIds: [], deletedCount: 0 }
      }

      // 2. Collect unique contract IDs for recalculation
      const contractIds = new Set<number>()
      existingMeasurements.forEach((m) => {
        if (m.contractId !== null) {
          contractIds.add(m.contractId)
        }
      })

      // 3. Delete all measurements
      const idsToDelete = existingMeasurements.map((m) => m.id)
      const deletedIds = await this.measurementRepository.txDeleteMany(ctx, idsToDelete)

      // 4. Recalculate all affected contracts
      for (const contractId of contractIds) {
        await this.contractQuantityService.txRecalculate(ctx, contractId)
      }

      // 5. Publish events for each deleted measurement
      for (const measurement of existingMeasurements) {
        if (deletedIds.includes(measurement.id)) {
          const event = createMeasurementDeletedEvent({
            measurementId: measurement.id,
            contractId: measurement.contractId,
            userId: input.userId,
            amountToPay: measurement.amountToPay,
          })
          await this.eventBus.publish(event)
        }
      }

      return {
        deletedIds,
        deletedCount: deletedIds.length,
      }
    })
  }
}
