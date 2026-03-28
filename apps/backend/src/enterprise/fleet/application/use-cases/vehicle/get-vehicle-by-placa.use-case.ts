import type { Vehicle } from '../../../domain/vehicle/vehicle.entity'
import type { VehicleRepository } from '../../../domain/vehicle/vehicle.repository'

export class GetVehicleByPlateUseCase {
  constructor(private readonly vehicleRepository: VehicleRepository) {}

  async execute(input: { plate: string }): Promise<Vehicle | null> {
    return await this.vehicleRepository.findByPlate(input.plate)
  }
}

export { GetVehicleByPlateUseCase as GetVehicleByPlacaUseCase }
