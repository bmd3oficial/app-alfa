import { ValidationError } from '@/shared/errors/domain-error'

export class InvalidCnhCategoryError extends ValidationError {
  constructor(category: string) {
    super(
      `Invalid CNH category: ${category}. Valid categories: A, B, C, D, E, AB, AC, AD, AE`,
      'INVALID_CNH_CATEGORY'
    )
    this.name = 'InvalidCnhCategoryError'
  }
}

export { InvalidCnhCategoryError as InvalidCNHCategoryError }
