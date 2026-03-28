import type { ContractRepository } from '@/enterprise/contracts/domain/contract.repository'
import { createContractId } from '@/enterprise/contracts/domain/value-objects/contract-id'
import { NotFoundError } from '@/shared/errors/domain-error'

/**
 * Input for getting contract info.
 */
export interface GetContractInfoInput {
  contractId: number
}

/**
 * Contract info returned for measurement form.
 */
export interface ContractInfo {
  id: number
  contractNumber: string | null
  title: string
  clientName: string
  unitType: string | null
  totalQuantity: string | null
  consumedQuantity: string | null
  remainingQuantity: string | null
  pricePerTon: string | null
  issRate: string | null
  irRate: string | null
  aliquota: string | null
  valorViagem: string | null
  valorKmRodado: string | null
  status: string
}

/**
 * Use case for getting contract info for the measurement form.
 * Returns contract data needed for amount calculations.
 */
export class GetContractInfoUseCase {
  constructor(private readonly contractRepository: ContractRepository) {}

  async execute(input: GetContractInfoInput): Promise<ContractInfo> {
    const contractId = createContractId(input.contractId)
    const contract = await this.contractRepository.findByIdWithClient(contractId)

    if (!contract) {
      throw new NotFoundError(`Contract with ID ${input.contractId} not found`, 'contract')
    }

    // Calculate remaining quantity
    let remainingQuantity: string | null = null
    if (contract.totalQuantity !== null && contract.consumedQuantity !== null) {
      const total = parseFloat(contract.totalQuantity)
      const consumed = parseFloat(contract.consumedQuantity)
      remainingQuantity = (total - consumed).toFixed(2)
    }

    return {
      id: contract.id,
      contractNumber: contract.contractNumber,
      title: contract.title,
      clientName: contract.client?.razaoSocial ?? 'Unknown',
      unitType: contract.unitType,
      totalQuantity: contract.totalQuantity,
      consumedQuantity: contract.consumedQuantity,
      remainingQuantity,
      pricePerTon: contract.pricePerTon,
      issRate: contract.issRate,
      irRate: contract.irRate,
      aliquota: contract.aliquota,
      valorViagem: contract.valorViagem,
      valorKmRodado: contract.valorKmRodado,
      status: contract.status,
    }
  }
}
