import { VehicleNotFoundError } from '../../../domain/vehicle/errors/vehicle-not-found.error'
import type { Vehicle } from '../../../domain/vehicle/vehicle.entity'
import type { VehicleRepository } from '../../../domain/vehicle/vehicle.repository'

export class GetVehicleUseCase {
  constructor(private readonly vehicleRepository: VehicleRepository) {}

  async execute(input: { vehicleId: string }): Promise<Vehicle> {
    const vehicle = await this.vehicleRepository.findById(input.vehicleId)

    if (!vehicle) {
      throw new VehicleNotFoundError(input.vehicleId)
    }

    return vehicle
  }
}
