import { OperationNotFoundError } from '../../domain/errors/operation.errors'
import type { Operation } from '../../domain/operation.entity'
import type { OperationRepository } from '../../domain/operation.repository'

export interface GetOperationInput {
  operationId: number
}

export class GetOperationUseCase {
  constructor(private readonly operationRepository: OperationRepository) {}

  async execute(input: GetOperationInput): Promise<Operation> {
    const operation = await this.operationRepository.findById(input.operationId)

    if (!operation) {
      throw new OperationNotFoundError(input.operationId)
    }

    return operation
  }
}
