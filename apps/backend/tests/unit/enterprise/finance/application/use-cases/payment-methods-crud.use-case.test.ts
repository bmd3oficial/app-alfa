import { beforeEach, describe, expect, it } from 'bun:test'
import {
  CreatePaymentMethodUseCase,
  DeletePaymentMethodUseCase,
  GetPaymentMethodUseCase,
  ListPaymentMethodsUseCase,
  UpdatePaymentMethodUseCase,
} from '@/enterprise/finance/application/use-cases/payment-methods-crud.use-case'
import { PaymentMethodNotFoundError } from '@/enterprise/finance/domain/errors/account.errors'
import {
  createPaymentMethod,
  resetPaymentMethodFactory,
} from '../../../../factories/finance-catalog.factory'
import { createMockPaymentMethodRepository } from '../../../../mocks/payment-method.repository.mock'

describe('Payment Methods CRUD Use Cases', () => {
  let mockRepo: ReturnType<typeof createMockPaymentMethodRepository>

  beforeEach(() => {
    resetPaymentMethodFactory()
    mockRepo = createMockPaymentMethodRepository()
  })

  describe('ListPaymentMethodsUseCase', () => {
    let useCase: ListPaymentMethodsUseCase

    beforeEach(() => {
      useCase = new ListPaymentMethodsUseCase(mockRepo)
    })

    it('should return all payment methods', async () => {
      const methods = [createPaymentMethod({ id: 1 }), createPaymentMethod({ id: 2 })]
      mockRepo._setFindAllResult(methods)

      const result = await useCase.execute()

      expect(result).toEqual(methods)
      expect(mockRepo.findAll).toHaveBeenCalledTimes(1)
    })

    it('should pass options to repository', async () => {
      mockRepo._setFindAllResult([])

      await useCase.execute({ activeOnly: true, skip: 0, limit: 50 })

      const callArgs = (mockRepo.findAll as Function).mock.calls[0]
      expect(callArgs[0]).toEqual({ activeOnly: true, skip: 0, limit: 50 })
    })

    it('should return empty array when no methods exist', async () => {
      mockRepo._setFindAllResult([])

      const result = await useCase.execute()

      expect(result).toEqual([])
    })
  })

  describe('GetPaymentMethodUseCase', () => {
    let useCase: GetPaymentMethodUseCase

    beforeEach(() => {
      useCase = new GetPaymentMethodUseCase(mockRepo)
    })

    it('should return payment method by id', async () => {
      const method = createPaymentMethod({ id: 1, name: 'PIX' })
      mockRepo._setFindByIdResult(method)

      const result = await useCase.execute(1)

      expect(result).toEqual(method)
    })

    it('should throw PaymentMethodNotFoundError when not found', async () => {
      mockRepo._setFindByIdResult(null)

      await expect(useCase.execute(999)).rejects.toThrow(PaymentMethodNotFoundError)
    })
  })

  describe('CreatePaymentMethodUseCase', () => {
    let useCase: CreatePaymentMethodUseCase

    beforeEach(() => {
      useCase = new CreatePaymentMethodUseCase(mockRepo)
    })

    it('should create payment method', async () => {
      const created = createPaymentMethod({ id: 1, name: 'PIX', description: 'Instant transfer' })
      mockRepo._setCreateResult(created)

      const result = await useCase.execute({
        name: 'PIX',
        description: 'Instant transfer',
      })

      expect(result).toEqual(created)
      expect(mockRepo.create).toHaveBeenCalledTimes(1)
    })
  })

  describe('UpdatePaymentMethodUseCase', () => {
    let useCase: UpdatePaymentMethodUseCase

    beforeEach(() => {
      useCase = new UpdatePaymentMethodUseCase(mockRepo)
    })

    it('should update payment method', async () => {
      const updated = createPaymentMethod({ id: 1, name: 'Updated PIX' })
      mockRepo._setUpdateResult(updated)

      const result = await useCase.execute(1, { name: 'Updated PIX' })

      expect(result).toEqual(updated)
    })

    it('should throw PaymentMethodNotFoundError when update returns null', async () => {
      mockRepo._setUpdateResult(null)

      await expect(useCase.execute(999, { name: 'Test' })).rejects.toThrow(
        PaymentMethodNotFoundError
      )
    })
  })

  describe('DeletePaymentMethodUseCase', () => {
    let useCase: DeletePaymentMethodUseCase

    beforeEach(() => {
      useCase = new DeletePaymentMethodUseCase(mockRepo)
    })

    it('should delete payment method', async () => {
      mockRepo._setDeleteResult(true)

      const result = await useCase.execute(1)

      expect(result).toEqual({ deleted: true, paymentMethodId: 1 })
    })

    it('should throw PaymentMethodNotFoundError when delete returns false', async () => {
      mockRepo._setDeleteResult(false)

      await expect(useCase.execute(999)).rejects.toThrow(PaymentMethodNotFoundError)
    })
  })
})
