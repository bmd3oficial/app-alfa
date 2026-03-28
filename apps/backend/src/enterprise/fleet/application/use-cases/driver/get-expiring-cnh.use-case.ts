import type {
  DriverRepository,
  DriverWithExpiringCnh,
} from '../../../domain/driver/driver.repository'

export class GetExpiringCnhUseCase {
  constructor(private readonly driverRepository: DriverRepository) {}

  async execute(input: { daysUntilExpiration?: number }): Promise<DriverWithExpiringCnh[]> {
    const days = input.daysUntilExpiration ?? 30
    return await this.driverRepository.findExpiringCnh(days)
  }
}

export { GetExpiringCnhUseCase as GetExpiringCNHUseCase }
