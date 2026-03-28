import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { SupplierContractNotFoundError } from '../../domain/errors/supplier.errors'
import type {
  SupplierContract,
  UpdateSupplierContractInput,
} from '../../domain/supplier-contract.entity'
import type { SupplierContractRepository } from '../../domain/supplier-contract.repository'

export interface UpdateSupplierContractUseCaseInput {
  contractId: number
  data: {
    contractNumber?: string | null
    title?: string
    description?: string | null
    contractType?: string | null
    contractValue?: string | null
    monthlyValue?: string | null
    unitType?: string | null
    totalQuantity?: string | null
    consumedQuantity?: string | null
    startDate?: string | Date
    endDate?: string | Date
    status?: 'Ativo' | 'Inativo' | 'Suspenso' | 'Encerrado'
    progressPercentage?: number | null
    paymentTerms?: string | null
    deliveryTerms?: string | null
    observations?: string | null
  }
}

export class UpdateSupplierContractUseCase {
  constructor(
    private readonly repository: SupplierContractRepository,
    private readonly uow: UnitOfWork
  ) {}

  async execute(input: UpdateSupplierContractUseCaseInput): Promise<SupplierContract> {
    return this.uow.transaction(async (ctx) => {
      const existingContract = await this.repository.txFindById(ctx, input.contractId)
      if (!existingContract) {
        throw new SupplierContractNotFoundError(input.contractId)
      }

      const updateInput: UpdateSupplierContractInput = {
        ...input.data,
        startDate:
          input.data.startDate !== undefined
            ? typeof input.data.startDate === 'string'
              ? new Date(input.data.startDate)
              : input.data.startDate
            : undefined,
        endDate:
          input.data.endDate !== undefined
            ? typeof input.data.endDate === 'string'
              ? new Date(input.data.endDate)
              : input.data.endDate
            : undefined,
      }

      const updated = await this.repository.txUpdate(ctx, input.contractId, updateInput)
      if (!updated) {
        throw new SupplierContractNotFoundError(input.contractId)
      }

      return updated
    })
  }
}
