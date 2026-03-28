import type { AccountCategory } from '@/enterprise/finance/domain/account.entity'
import type {
  CategoryRepository,
  CreateCategoryInput,
  UpdateCategoryInput,
} from '@/enterprise/finance/domain/account.repository'
import { CategoryNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'

export class ListCategoriesUseCase {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async execute(options?: { activeOnly?: boolean; skip?: number; limit?: number }) {
    return this.categoryRepository.findAll(options)
  }
}

export class GetCategoryUseCase {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async execute(id: number): Promise<AccountCategory> {
    const category = await this.categoryRepository.findById(id)
    if (!category) {
      throw new CategoryNotFoundError(id)
    }
    return category
  }
}

export class CreateCategoryUseCase {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async execute(input: CreateCategoryInput): Promise<AccountCategory> {
    return this.categoryRepository.create(input)
  }
}

export class UpdateCategoryUseCase {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async execute(id: number, input: UpdateCategoryInput): Promise<AccountCategory> {
    const updated = await this.categoryRepository.update(id, input)
    if (!updated) {
      throw new CategoryNotFoundError(id)
    }
    return updated
  }
}

export class DeleteCategoryUseCase {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async execute(id: number) {
    const deleted = await this.categoryRepository.delete(id)
    if (!deleted) {
      throw new CategoryNotFoundError(id)
    }
    return { deleted, categoryId: id }
  }
}
