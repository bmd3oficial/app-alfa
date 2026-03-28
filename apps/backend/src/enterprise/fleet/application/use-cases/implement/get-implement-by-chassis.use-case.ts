import { ImplementNotFoundError } from '../../../domain/implement/errors/implement-not-found.error'
import type { Implement } from '../../../domain/implement/implement.entity'
import type { ImplementRepository } from '../../../domain/implement/implement.repository'

export interface GetImplementByChassisInput {
  chassis: string
}

export class GetImplementByChassisUseCase {
  constructor(private readonly implementRepository: ImplementRepository) {}

  async execute(input: GetImplementByChassisInput): Promise<Implement> {
    const implement = await this.implementRepository.findByChassis(input.chassis)
    if (!implement) {
      throw new ImplementNotFoundError(`chassis:${input.chassis}`)
    }
    return implement
  }
}
