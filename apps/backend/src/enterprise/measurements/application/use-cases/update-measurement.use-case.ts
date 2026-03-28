import type { ContractRepository } from '@/enterprise/contracts/domain/contract.repository'
import { ContractNotFoundError } from '@/enterprise/contracts/domain/errors/contract.errors'
import type { ContractQuantityService } from '@/enterprise/contracts/domain/services/contract-quantity.service'
import { createContractId } from '@/enterprise/contracts/domain/value-objects/contract-id'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { MeasurementNotFoundError } from '../../domain/errors/measurement.errors'
import { createMeasurementUpdatedEvent } from '../../domain/events/measurement.events'
import type { Measurement, MeasurementStatus } from '../../domain/measurement.entity'
import type { MeasurementRepository } from '../../domain/measurement.repository'
import {
  type ContractPricing,
  type ContractType,
  calculateMeasurementAmount,
} from '../../domain/services/measurement-calculator'

/**
 * Input for updating a measurement.
 */
export interface UpdateMeasurementInput {
  measurementId: number
  userId: string // User making the update
  data: {
    contractId?: number
    driverId?: number | null
    client?: string
    driver?: string
    plate?: string
    contractDate?: string
    time?: string | null
    ticket?: string | null
    netWeight?: string | null
    finalDisposition?: string | null
    tipoMedicao?: string | null
    kmInicial?: string | null
    kmFinal?: string | null
    custoViagem?: string | null
    observations?: string | null
    status?: MeasurementStatus
  }
}

/**
 * Use case for updating an existing measurement.
 *
 * Business rules:
 * - Measurement must exist
 * - If contract changes, validate new contract exists
 * - Recalculate amounts if measurement data changes
 * - Update contract consumed_quantity
 * - Emit MeasurementUpdated event
 */
export class UpdateMeasurementUseCase {
  constructor(
    private readonly measurementRepository: MeasurementRepository,
    private readonly contractRepository: ContractRepository,
    private readonly contractQuantityService: ContractQuantityService,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: UpdateMeasurementInput): Promise<Measurement> {
    return this.uow.transaction(async (ctx) => {
      // 1. Get existing measurement
      const existingMeasurement = await this.measurementRepository.txFindById(
        ctx,
        input.measurementId
      )

      if (!existingMeasurement) {
        throw new MeasurementNotFoundError(input.measurementId)
      }

      // Track old values for event
      const oldAmountToPay = existingMeasurement.amountToPay
      const oldContractId = existingMeasurement.contractId

      // 2. Determine target contract (new or existing)
      const targetContractId = input.data.contractId ?? existingMeasurement.contractId

      // 3. Check if we need to recalculate amounts
      const needsRecalculation = this.needsAmountRecalculation(input.data, existingMeasurement)

      let calculatedFields = {}

      if (needsRecalculation && targetContractId) {
        // Get contract for pricing
        const contractId = createContractId(targetContractId)
        const contract = await this.contractRepository.txFindById(ctx, contractId)

        if (!contract) {
          throw new ContractNotFoundError(targetContractId)
        }

        // Calculate new amounts
        const contractPricing: ContractPricing = {
          unitType: (contract.unitType as ContractType) || 'TONELADA',
          pricePerTon: contract.pricePerTon,
          valorKmRodado: contract.valorKmRodado,
          valorViagem: contract.valorViagem,
          issRate: contract.issRate,
          irRate: contract.irRate,
        }

        // Merge existing data with new data for calculation
        const measurementData = {
          netWeight: input.data.netWeight ?? existingMeasurement.netWeight,
          kmInicial: input.data.kmInicial ?? existingMeasurement.kmInicial,
          kmFinal: input.data.kmFinal ?? existingMeasurement.kmFinal,
        }

        const calculatedAmount = calculateMeasurementAmount(contractPricing, measurementData)

        calculatedFields = {
          amountToPay: calculatedAmount.amountToPay,
          aliquot: calculatedAmount.aliquot,
          iss: calculatedAmount.iss,
          ir: calculatedAmount.ir,
          pricePerTon: calculatedAmount.pricePerTon,
          issRate: calculatedAmount.issRate,
          irRate: calculatedAmount.irRate,
        }
      }

      // 4. Update the measurement
      const updateData = {
        ...input.data,
        ...calculatedFields,
      }

      const updatedMeasurement = await this.measurementRepository.txUpdate(
        ctx,
        input.measurementId,
        updateData
      )

      if (!updatedMeasurement) {
        throw new MeasurementNotFoundError(input.measurementId)
      }

      // 5. Update contract consumed quantities
      // If contract changed, recalculate both old and new contracts
      if (oldContractId && oldContractId !== targetContractId) {
        await this.contractQuantityService.txRecalculate(ctx, oldContractId)
      }

      if (targetContractId) {
        await this.contractQuantityService.txRecalculate(ctx, targetContractId)
      }

      // 6. Publish domain event
      const event = createMeasurementUpdatedEvent({
        measurementId: updatedMeasurement.id,
        contractId: updatedMeasurement.contractId,
        userId: input.userId,
        changes: input.data as Record<string, unknown>,
        oldAmountToPay,
        newAmountToPay: updatedMeasurement.amountToPay,
      })
      await this.eventBus.publish(event)

      return updatedMeasurement
    })
  }

  /**
   * Checks if the update requires recalculating amounts.
   * This is needed when measurement values or contract changes.
   */
  private needsAmountRecalculation(
    data: UpdateMeasurementInput['data'],
    existing: Measurement
  ): boolean {
    // Contract change always requires recalculation
    if (data.contractId !== undefined && data.contractId !== existing.contractId) {
      return true
    }

    // Changes to measurement values require recalculation
    if (data.netWeight !== undefined && data.netWeight !== existing.netWeight) {
      return true
    }

    if (data.kmInicial !== undefined && data.kmInicial !== existing.kmInicial) {
      return true
    }

    if (data.kmFinal !== undefined && data.kmFinal !== existing.kmFinal) {
      return true
    }

    return false
  }
}
