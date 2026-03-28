import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { parseDateOptional } from '@/shared/domain/value-objects/date-utils'
import type { Contract, ContractStatus } from '../../domain/contract.entity'
import type { ContractRepository } from '../../domain/contract.repository'
import {
  ConsumedQuantityNotEditableError,
  ContractNotFoundError,
  ContractNumberAlreadyExistsError,
} from '../../domain/errors/contract.errors'
import { createContractUpdatedEvent } from '../../domain/events/contract.events'
import {
  validateEffectiveContractDates,
  validateUnitType,
} from '../../domain/services/contract-validation.service'
import { createContractId } from '../../domain/value-objects/contract-id'

export interface UpdateContractInput {
  contractId: number
  data: {
    contractNumber?: string | null
    title?: string
    description?: string | null
    contractType?: string | null
    clientId?: number
    contractValue?: string | null
    monthlyValue?: string | null
    unitType?: string | null
    totalQuantity?: string | null
    consumedQuantity?: string | null // Will be rejected
    unitPrice?: string | null
    pricePerTon?: string | null
    issRate?: string | null
    irRate?: string | null
    localColeta?: string | null
    valorDisposicao?: string | null
    valorCobrado?: string | null
    valorViagem?: string | null
    valorKmRodado?: string | null
    aliquota?: string | null
    startDate?: Date | string
    endDate?: Date | string
    signingDate?: Date | string | null
    status?: ContractStatus
    paymentTerms?: string | null
    deliveryTerms?: string | null
    billingFrequency?: string | null
    observations?: string | null
    contractConditions?: string | null
    renewalTerms?: string | null
    alertDaysBeforeExpiry?: number | null
    autoRenewal?: boolean | null
    renewalPeriodMonths?: number | null
  }
  userId: string
}

export class UpdateContractUseCase {
  constructor(
    private readonly contractRepository: ContractRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: UpdateContractInput): Promise<Contract> {
    const contractId = createContractId(input.contractId)

    return this.uow.transaction(async (ctx) => {
      // Check if contract exists
      const existingContract = await this.contractRepository.txFindById(ctx, contractId)
      if (!existingContract) {
        throw new ContractNotFoundError(input.contractId)
      }

      // Reject attempts to update consumed_quantity directly
      if (input.data.consumedQuantity !== undefined) {
        throw new ConsumedQuantityNotEditableError()
      }

      // Validate unit type if provided
      validateUnitType(input.data.unitType)

      // Parse dates if provided
      const startDate = parseDateOptional(input.data.startDate)
      const endDate = parseDateOptional(input.data.endDate)
      const signingDate = parseDateOptional(input.data.signingDate)

      // Validate dates if both are being updated
      const effectiveStartDate = startDate ?? existingContract.startDate
      const effectiveEndDate = endDate ?? existingContract.endDate
      validateEffectiveContractDates(effectiveStartDate, effectiveEndDate)

      // Check if contract number is unique (if changing)
      if (
        input.data.contractNumber &&
        input.data.contractNumber !== existingContract.contractNumber
      ) {
        const contractWithNumber = await this.contractRepository.txFindByContractNumber(
          ctx,
          input.data.contractNumber
        )
        if (contractWithNumber) {
          throw new ContractNumberAlreadyExistsError(input.data.contractNumber)
        }
      }

      // Build update data (excluding consumedQuantity and undefined values)
      const { consumedQuantity: _, ...dataWithoutConsumed } = input.data
      const rawUpdateData = {
        ...dataWithoutConsumed,
        startDate,
        endDate,
        signingDate,
      }

      // Remove undefined values using functional approach (immutable)
      const updateData = Object.fromEntries(
        Object.entries(rawUpdateData).filter(([, value]) => value !== undefined)
      )

      // Update the contract
      const updatedContract = await this.contractRepository.txUpdate(ctx, contractId, updateData)

      if (!updatedContract) {
        throw new ContractNotFoundError(input.contractId)
      }

      // Publish domain event
      await this.eventBus.publish(
        createContractUpdatedEvent({
          contractId: updatedContract.id,
          changes: updateData,
          userId: input.userId,
        })
      )

      return updatedContract
    })
  }
}
