import type { ContractRepository } from '@/enterprise/contracts/domain/contract.repository'
import { ContractNotFoundError } from '@/enterprise/contracts/domain/errors/contract.errors'
import type { ContractQuantityService } from '@/enterprise/contracts/domain/services/contract-quantity.service'
import { createContractId } from '@/enterprise/contracts/domain/value-objects/contract-id'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { EntityCreationFailedError, ValidationError } from '@/shared/errors/domain-error'
import { createMeasurementCreatedEvent } from '../../domain/events/measurement.events'
import type { Measurement } from '../../domain/measurement.entity'
import type { MeasurementRepository } from '../../domain/measurement.repository'
import {
  type ContractPricing,
  type ContractType,
  calculateMeasurementAmount,
} from '../../domain/services/measurement-calculator'

/**
 * Input for creating a new measurement.
 */
export interface CreateMeasurementInput {
  contractId: number
  userId: string
  driverId?: number | null
  client: string
  driver: string
  plate: string
  contractDate: string
  time?: string | null
  ticket?: string | null
  netWeight?: string | null
  finalDisposition?: string | null
  tipoMedicao?: string | null
  kmInicial?: string | null
  kmFinal?: string | null
  custoViagem?: string | null
  observations?: string | null
}

/**
 * Use case for creating a new measurement.
 *
 * Business rules:
 * - Contract must exist and be valid
 * - Amounts are calculated based on contract type (TONELADA, FIXO, VIAGEM)
 * - Contract consumed_quantity is updated after creation
 * - MeasurementCreated event is published
 */
export class CreateMeasurementUseCase {
  constructor(
    private readonly measurementRepository: MeasurementRepository,
    private readonly contractRepository: ContractRepository,
    private readonly contractQuantityService: ContractQuantityService,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: CreateMeasurementInput): Promise<Measurement> {
    // Validate required fields
    this.validateInput(input)

    return this.uow.transaction(async (ctx) => {
      // 1. Get contract and validate it exists
      const contractId = createContractId(input.contractId)
      const contract = await this.contractRepository.txFindById(ctx, contractId)

      if (!contract) {
        throw new ContractNotFoundError(input.contractId)
      }

      // 2. Calculate amounts based on contract type
      const contractPricing: ContractPricing = {
        unitType: (contract.unitType as ContractType) || 'TONELADA',
        pricePerTon: contract.pricePerTon,
        valorKmRodado: contract.valorKmRodado,
        valorViagem: contract.valorViagem,
        issRate: contract.issRate,
        irRate: contract.irRate,
      }

      const calculatedAmount = calculateMeasurementAmount(contractPricing, {
        netWeight: input.netWeight,
        kmInicial: input.kmInicial,
        kmFinal: input.kmFinal,
      })

      // 3. Create the measurement
      const measurement = await this.measurementRepository.txCreate(ctx, {
        contractId: input.contractId,
        userId: input.userId,
        driverId: input.driverId ?? null,
        client: input.client,
        driver: input.driver,
        plate: input.plate,
        contractDate: input.contractDate,
        time: input.time ?? null,
        ticket: input.ticket ?? null,
        netWeight: input.netWeight ?? null,
        finalDisposition: input.finalDisposition ?? null,
        tipoMedicao: input.tipoMedicao ?? null,
        kmInicial: input.kmInicial ?? null,
        kmFinal: input.kmFinal ?? null,
        custoViagem: input.custoViagem ?? null,
        amountToPay: calculatedAmount.amountToPay,
        aliquot: calculatedAmount.aliquot,
        iss: calculatedAmount.iss,
        ir: calculatedAmount.ir,
        pricePerTon: calculatedAmount.pricePerTon,
        issRate: calculatedAmount.issRate,
        irRate: calculatedAmount.irRate,
        observations: input.observations ?? null,
        status: 'Em Aberto',
      })

      if (!measurement) {
        throw new EntityCreationFailedError('Measurement')
      }

      // 4. Update contract consumed quantity
      await this.contractQuantityService.txRecalculate(ctx, input.contractId)

      // 5. Publish domain event
      const event = createMeasurementCreatedEvent({
        measurementId: measurement.id,
        contractId: measurement.contractId,
        userId: measurement.userId,
        client: measurement.client,
        driver: measurement.driver,
        amountToPay: measurement.amountToPay,
      })
      await this.eventBus.publish(event)

      return measurement
    })
  }

  private validateInput(input: CreateMeasurementInput): void {
    if (!input.contractId) {
      throw new ValidationError('Contract ID is required', 'contractId')
    }

    if (!input.userId) {
      throw new ValidationError('User ID is required', 'userId')
    }

    if (!input.client || input.client.trim() === '') {
      throw new ValidationError('Client name is required', 'client')
    }

    if (!input.driver || input.driver.trim() === '') {
      throw new ValidationError('Driver name is required', 'driver')
    }

    if (!input.plate || input.plate.trim() === '') {
      throw new ValidationError('Plate is required', 'plate')
    }

    if (!input.contractDate || input.contractDate.trim() === '') {
      throw new ValidationError('Contract date is required', 'contractDate')
    }

    // Validate date format (YYYY-MM-DD)
    const datePattern = /^\d{4}-\d{2}-\d{2}$/
    if (!datePattern.test(input.contractDate)) {
      throw new ValidationError('Contract date must be in YYYY-MM-DD format', 'contractDate')
    }
  }
}
