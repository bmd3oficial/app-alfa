import type {
  ImplementRepository,
  ImplementWithExpiringDoc,
} from '../../../domain/implement/implement.repository'

export interface GetExpiringDocumentsInput {
  daysUntilExpiration?: number
}

export class GetExpiringDocumentsUseCase {
  constructor(private readonly implementRepository: ImplementRepository) {}

  async execute(input: GetExpiringDocumentsInput = {}): Promise<ImplementWithExpiringDoc[]> {
    const days = input.daysUntilExpiration ?? 30
    return await this.implementRepository.findExpiringDocuments(days)
  }
}
