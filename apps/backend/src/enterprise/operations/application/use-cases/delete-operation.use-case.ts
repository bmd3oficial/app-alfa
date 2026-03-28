import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { OperationNotFoundError } from '../../domain/errors/operation.errors'
import type { OperationRepository } from '../../domain/operation.repository'

export interface DeleteOperationInput {
  operationId: number
}

export class DeleteOperationUseCase {
  constructor(
    private readonly operationRepository: OperationRepository,
    private readonly uow: UnitOfWork
  ) {}

  async execute(input: DeleteOperationInput): Promise<void> {
    return this.uow.transaction(async (ctx) => {
      const existing = await this.operationRepository.txFindById(ctx, input.operationId)
      if (!existing) {
        throw new OperationNotFoundError(input.operationId)
      }

      await this.operationRepository.txDelete(ctx, input.operationId)
    })
  }
}
