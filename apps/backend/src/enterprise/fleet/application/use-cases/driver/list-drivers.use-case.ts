import type { Driver } from '../../../domain/driver/driver.entity'
import type { DriverFilters, DriverRepository } from '../../../domain/driver/driver.repository'

export class ListDriversUseCase {
  constructor(private readonly driverRepository: DriverRepository) {}

  async execute(filters?: DriverFilters): Promise<Driver[]> {
    return await this.driverRepository.findMany(filters)
  }
}
