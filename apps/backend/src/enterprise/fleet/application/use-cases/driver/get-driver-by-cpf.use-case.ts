import type { Driver } from '../../../domain/driver/driver.entity'
import type { DriverRepository } from '../../../domain/driver/driver.repository'
import { DriverNotFoundError } from '../../../domain/driver/errors/driver-not-found.error'

export class GetDriverByCpfUseCase {
  constructor(private readonly driverRepository: DriverRepository) {}

  async execute(input: { cpf: string }): Promise<Driver> {
    const driver = await this.driverRepository.findByCpf(input.cpf)

    if (!driver) {
      throw new DriverNotFoundError(`CPF ${input.cpf}`)
    }

    return driver
  }
}

export { GetDriverByCpfUseCase as GetDriverByCPFUseCase }
