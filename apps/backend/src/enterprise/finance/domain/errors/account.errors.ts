import { DomainError, NotFoundError, ValidationError } from '@/shared/errors/domain-error'

export class AccountNotFoundError extends NotFoundError {
  constructor(accountId: string | number) {
    super('Account', String(accountId))
  }
}

export class CategoryNotFoundError extends NotFoundError {
  constructor(categoryId: string | number) {
    super('AccountCategory', String(categoryId))
  }
}

export class CostCenterNotFoundError extends NotFoundError {
  constructor(costCenterId: string | number) {
    super('CostCenter', String(costCenterId))
  }
}

export class PaymentMethodNotFoundError extends NotFoundError {
  constructor(paymentMethodId: string | number) {
    super('PaymentMethod', String(paymentMethodId))
  }
}

export class BankAccountNotFoundError extends NotFoundError {
  constructor(bankAccountId: string | number) {
    super('BankAccount', String(bankAccountId))
  }
}

export class AttachmentNotFoundError extends NotFoundError {
  constructor(attachmentId: string | number) {
    super('AccountAttachment', String(attachmentId))
  }
}

export class InvalidAccountStatusTransitionError extends ValidationError {
  constructor(currentStatus: string, targetStatus: string) {
    super(`Invalid status transition from '${currentStatus}' to '${targetStatus}'`, 'status')
  }
}

export class CostCenterCodeAlreadyExistsError extends DomainError {
  constructor(code: string) {
    super(`Cost center with code '${code}' already exists`, 'CONFLICT')
    this.name = 'CostCenterCodeAlreadyExistsError'
  }
}

export class InvalidBulkActionError extends ValidationError {
  constructor(action: string) {
    super(`Invalid bulk action: '${action}'`, 'action')
  }
}
