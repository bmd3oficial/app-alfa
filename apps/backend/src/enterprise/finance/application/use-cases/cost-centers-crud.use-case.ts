import type { CostCenter } from '@/enterprise/finance/domain/account.entity'
import type {
  CostCenterRepository,
  CreateCostCenterInput,
  UpdateCostCenterInput,
} from '@/enterprise/finance/domain/account.repository'
import {
  CostCenterCodeAlreadyExistsError,
  CostCenterNotFoundError,
} from '@/enterprise/finance/domain/errors/account.errors'

export class ListCostCentersUseCase {
  constructor(private readonly costCenterRepository: CostCenterRepository) {}

  async execute(options?: { activeOnly?: boolean; skip?: number; limit?: number }) {
    return this.costCenterRepository.findAll(options)
  }
}

export class GetCostCenterUseCase {
  constructor(private readonly costCenterRepository: CostCenterRepository) {}

  async execute(id: number): Promise<CostCenter> {
    const costCenter = await this.costCenterRepository.findById(id)
    if (!costCenter) {
      throw new CostCenterNotFoundError(id)
    }
    return costCenter
  }
}

export class CreateCostCenterUseCase {
  constructor(private readonly costCenterRepository: CostCenterRepository) {}

  async execute(input: CreateCostCenterInput): Promise<CostCenter> {
    const existing = await this.costCenterRepository.findByCode(input.code)
    if (existing) {
      throw new CostCenterCodeAlreadyExistsError(input.code)
    }
    return this.costCenterRepository.create(input)
  }
}

export class UpdateCostCenterUseCase {
  constructor(private readonly costCenterRepository: CostCenterRepository) {}

  async execute(id: number, input: UpdateCostCenterInput): Promise<CostCenter> {
    if (input.code) {
      const existing = await this.costCenterRepository.findByCode(input.code)
      if (existing && existing.id !== id) {
        throw new CostCenterCodeAlreadyExistsError(input.code)
      }
    }

    const updated = await this.costCenterRepository.update(id, input)
    if (!updated) {
      throw new CostCenterNotFoundError(id)
    }
    return updated
  }
}

export class DeleteCostCenterUseCase {
  constructor(private readonly costCenterRepository: CostCenterRepository) {}

  async execute(id: number) {
    const deleted = await this.costCenterRepository.delete(id)
    if (!deleted) {
      throw new CostCenterNotFoundError(id)
    }
    return { deleted, costCenterId: id }
  }
}
