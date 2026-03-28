import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { SupplierNotFoundError } from '../../domain/errors/supplier.errors'
import type { SupplierRepository } from '../../domain/supplier.repository'
import type {
  CreateSupplierContractInput,
  SupplierContract,
} from '../../domain/supplier-contract.entity'
import type { SupplierContractRepository } from '../../domain/supplier-contract.repository'

export interface CreateSupplierContractUseCaseInput {
  supplierId: number
  contractNumber?: string | null
  title: string
  description?: string | null
  contractType?: string | null
  contractValue?: string | null
  monthlyValue?: string | null
  unitType?: string | null
  totalQuantity?: string | null
  startDate: string | Date
  endDate: string | Date
  status?: 'Ativo' | 'Inativo' | 'Suspenso' | 'Encerrado'
  paymentTerms?: string | null
  deliveryTerms?: string | null
  observations?: string | null
}

export class CreateSupplierContractUseCase {
  constructor(
    private readonly supplierRepository: SupplierRepository,
    private readonly contractRepository: SupplierContractRepository,
    private readonly uow: UnitOfWork
  ) {}

  async execute(input: CreateSupplierContractUseCaseInput): Promise<SupplierContract> {
    return this.uow.transaction(async (ctx) => {
      const supplier = await this.supplierRepository.txFindById(ctx, input.supplierId)
      if (!supplier) {
        throw new SupplierNotFoundError(input.supplierId)
      }

      const createInput: CreateSupplierContractInput = {
        supplierId: input.supplierId,
        contractNumber: input.contractNumber,
        title: input.title,
        description: input.description,
        contractType: input.contractType,
        contractValue: input.contractValue,
        monthlyValue: input.monthlyValue,
        unitType: input.unitType,
        totalQuantity: input.totalQuantity,
        startDate:
          typeof input.startDate === 'string' ? new Date(input.startDate) : input.startDate,
        endDate: typeof input.endDate === 'string' ? new Date(input.endDate) : input.endDate,
        status: input.status,
        paymentTerms: input.paymentTerms,
        deliveryTerms: input.deliveryTerms,
        observations: input.observations,
      }

      return this.contractRepository.txCreate(ctx, createInput)
    })
  }
}
