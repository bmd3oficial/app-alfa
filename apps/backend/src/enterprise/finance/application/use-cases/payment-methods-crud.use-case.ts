import type { PaymentMethod } from '@/enterprise/finance/domain/account.entity'
import type {
  CreatePaymentMethodInput,
  PaymentMethodRepository,
  UpdatePaymentMethodInput,
} from '@/enterprise/finance/domain/account.repository'
import { PaymentMethodNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'

export class ListPaymentMethodsUseCase {
  constructor(private readonly paymentMethodRepository: PaymentMethodRepository) {}

  async execute(options?: { activeOnly?: boolean; skip?: number; limit?: number }) {
    return this.paymentMethodRepository.findAll(options)
  }
}

export class GetPaymentMethodUseCase {
  constructor(private readonly paymentMethodRepository: PaymentMethodRepository) {}

  async execute(id: number): Promise<PaymentMethod> {
    const method = await this.paymentMethodRepository.findById(id)
    if (!method) {
      throw new PaymentMethodNotFoundError(id)
    }
    return method
  }
}

export class CreatePaymentMethodUseCase {
  constructor(private readonly paymentMethodRepository: PaymentMethodRepository) {}

  async execute(input: CreatePaymentMethodInput): Promise<PaymentMethod> {
    return this.paymentMethodRepository.create(input)
  }
}

export class UpdatePaymentMethodUseCase {
  constructor(private readonly paymentMethodRepository: PaymentMethodRepository) {}

  async execute(id: number, input: UpdatePaymentMethodInput): Promise<PaymentMethod> {
    const updated = await this.paymentMethodRepository.update(id, input)
    if (!updated) {
      throw new PaymentMethodNotFoundError(id)
    }
    return updated
  }
}

export class DeletePaymentMethodUseCase {
  constructor(private readonly paymentMethodRepository: PaymentMethodRepository) {}

  async execute(id: number) {
    const deleted = await this.paymentMethodRepository.delete(id)
    if (!deleted) {
      throw new PaymentMethodNotFoundError(id)
    }
    return { deleted, paymentMethodId: id }
  }
}
