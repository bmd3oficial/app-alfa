import type { Vehicle } from '../../../domain/vehicle/vehicle.entity'
import type { VehicleFilters, VehicleRepository } from '../../../domain/vehicle/vehicle.repository'

export class ListVehiclesUseCase {
  constructor(private readonly vehicleRepository: VehicleRepository) {}

  async execute(input?: VehicleFilters): Promise<Vehicle[]> {
    return await this.vehicleRepository.findMany(input)
  }
}
