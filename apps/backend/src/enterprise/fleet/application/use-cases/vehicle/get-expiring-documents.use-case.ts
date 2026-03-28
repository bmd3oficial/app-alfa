import type {
  VehicleRepository,
  VehicleWithExpiringDoc,
} from '../../../domain/vehicle/vehicle.repository'

export class GetExpiringDocumentsUseCase {
  constructor(private readonly vehicleRepository: VehicleRepository) {}

  async execute(input: { daysUntilExpiration: number }): Promise<VehicleWithExpiringDoc[]> {
    return await this.vehicleRepository.findExpiringDocuments(input.daysUntilExpiration)
  }
}
