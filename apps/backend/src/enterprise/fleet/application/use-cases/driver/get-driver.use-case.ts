import type { Driver } from '../../../domain/driver/driver.entity'
import type { DriverRepository } from '../../../domain/driver/driver.repository'
import { DriverNotFoundError } from '../../../domain/driver/errors/driver-not-found.error'

export class GetDriverUseCase {
  constructor(private readonly driverRepository: DriverRepository) {}

  async execute(input: { driverId: string }): Promise<Driver> {
    const driver = await this.driverRepository.findById(input.driverId)

    if (!driver) {
      throw new DriverNotFoundError(input.driverId)
    }

    return driver
  }
}
