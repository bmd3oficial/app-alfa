import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { parseDate, parseDateOptional } from '@/shared/domain/value-objects/date-utils'
import type { Contract, ContractStatus } from '../../domain/contract.entity'
import type { ContractRepository } from '../../domain/contract.repository'
import { ContractNumberAlreadyExistsError } from '../../domain/errors/contract.errors'
import { createContractCreatedEvent } from '../../domain/events/contract.events'
import {
  validateContractDates,
  validateUnitType,
} from '../../domain/services/contract-validation.service'

export interface CreateContractInput {
  contractNumber?: string | null
  title: string
  description?: string | null
  contractType?: string | null
  clientId: number
  contractValue?: string | null
  monthlyValue?: string | null
  unitType?: string | null
  totalQuantity?: string | null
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
  startDate: Date | string
  endDate: Date | string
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
  userId: string
}

export class CreateContractUseCase {
  constructor(
    private readonly contractRepository: ContractRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: CreateContractInput): Promise<Contract> {
    return this.uow.transaction(async (ctx) => {
      // Validate unit type if provided
      validateUnitType(input.unitType)

      // Parse dates
      const startDate = parseDate(input.startDate)
      const endDate = parseDate(input.endDate)
      const signingDate = parseDateOptional(input.signingDate) ?? null

      // Validate dates
      validateContractDates(startDate, endDate)

      // Check if contract number is unique (if provided)
      if (input.contractNumber) {
        const existingContract = await this.contractRepository.txFindByContractNumber(
          ctx,
          input.contractNumber
        )
        if (existingContract) {
          throw new ContractNumberAlreadyExistsError(input.contractNumber)
        }
      }

      // Create the contract
      const contract = await this.contractRepository.txCreate(ctx, {
        ...input,
        startDate,
        endDate,
        signingDate,
      })

      // Publish domain event
      await this.eventBus.publish(
        createContractCreatedEvent({
          contractId: contract.id,
          contractNumber: contract.contractNumber,
          title: contract.title,
          clientId: contract.clientId,
          userId: contract.userId,
        })
      )

      return contract
    })
  }
}
