import type { MeasurementRepository, UniqueValue } from '../../domain/measurement.repository'

/**
 * Result of listing unique clients.
 */
export interface ListUniqueClientsResult {
  clients: UniqueValue[]
}

/**
 * Use case for listing unique clients from measurements.
 * Returns distinct client names for dropdown lists.
 */
export class ListUniqueClientsUseCase {
  constructor(private readonly measurementRepository: MeasurementRepository) {}

  async execute(): Promise<ListUniqueClientsResult> {
    const clients = await this.measurementRepository.findUniqueClients()
    return { clients }
  }
}
