import type { Implement } from '../../../domain/implement/implement.entity'
import type {
  ImplementFilters,
  ImplementRepository,
} from '../../../domain/implement/implement.repository'

export class ListImplementsUseCase {
  constructor(private readonly implementRepository: ImplementRepository) {}

  async execute(filters?: ImplementFilters): Promise<Implement[]> {
    return await this.implementRepository.findMany(filters)
  }
}
