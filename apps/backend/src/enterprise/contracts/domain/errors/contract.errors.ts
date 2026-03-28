import { ConflictError, NotFoundError, ValidationError } from '@/shared/errors/domain-error'

export class ContractNotFoundError extends NotFoundError {
  constructor(identifier: number | string) {
    super('Contract', String(identifier))
  }
}

export class ContractAttachmentNotFoundError extends NotFoundError {
  constructor(attachmentId: number) {
    super('ContractAttachment', String(attachmentId))
  }
}

export class ContractNumberAlreadyExistsError extends ConflictError {
  constructor(contractNumber: string) {
    super(`Contract number already exists: ${contractNumber}`)
  }
}

export class InvalidUnitTypeError extends ValidationError {
  constructor(unitType: string) {
    super(`Invalid unit type: ${unitType}. Must be TONELADA, FIXO, or VIAGEM`, 'unitType')
  }
}

export class InvalidContractDatesError extends ValidationError {
  constructor() {
    super('End date must be after start date', 'endDate')
  }
}

export class ConsumedQuantityNotEditableError extends ValidationError {
  constructor() {
    super(
      'Consumed quantity cannot be edited directly. It is calculated automatically from measurements.',
      'consumedQuantity'
    )
  }
}

export class ContractHasActiveMeasurementsError extends ConflictError {
  constructor(contractId: number) {
    super(`Cannot delete contract ${contractId} because it has active measurements`)
  }
}

export class AttachmentTooLargeError extends ValidationError {
  constructor(maxSize: number) {
    super(`File size exceeds maximum allowed size of ${maxSize / (1024 * 1024)}MB`, 'file')
  }
}
