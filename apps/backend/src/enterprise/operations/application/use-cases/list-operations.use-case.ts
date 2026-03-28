import type { Operation, OperationStatus } from '../../domain/operation.entity'
import type { OperationRepository } from '../../domain/operation.repository'

export interface ListOperationsInput {
  limit?: number
  offset?: number
  status?: OperationStatus
  search?: string
  driverId?: number
  vehicleId?: number
  clientId?: number
  contractId?: number
}

export interface ListOperationsResult {
  operations: Operation[]
  total: number
}

export class ListOperationsUseCase {
  constructor(private readonly operationRepository: OperationRepository) {}

  async execute(input: ListOperationsInput): Promise<ListOperationsResult> {
    const [operations, total] = await Promise.all([
      this.operationRepository.findAll(input),
      this.operationRepository.count({
        status: input.status,
        search: input.search,
        driverId: input.driverId,
        vehicleId: input.vehicleId,
        clientId: input.clientId,
        contractId: input.contractId,
      }),
    ])

    return { operations, total }
  }
}
