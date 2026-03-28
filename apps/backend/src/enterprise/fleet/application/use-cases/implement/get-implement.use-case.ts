import { ImplementNotFoundError } from '../../../domain/implement/errors/implement-not-found.error'
import type { Implement } from '../../../domain/implement/implement.entity'
import type { ImplementRepository } from '../../../domain/implement/implement.repository'

export interface GetImplementInput {
  implementId: string
}

export class GetImplementUseCase {
  constructor(private readonly implementRepository: ImplementRepository) {}

  async execute(input: GetImplementInput): Promise<Implement> {
    const implement = await this.implementRepository.findById(input.implementId)
    if (!implement) {
      throw new ImplementNotFoundError(input.implementId)
    }
    return implement
  }
}
