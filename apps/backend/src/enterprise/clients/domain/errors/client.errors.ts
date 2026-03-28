import { ConflictError, NotFoundError, ValidationError } from '@/shared/errors/domain-error'

export class ClientNotFoundError extends NotFoundError {
  constructor(identifier: number | string) {
    super('Client', String(identifier))
  }
}

export class TaxIdAlreadyExistsError extends ConflictError {
  constructor(taxId: string) {
    super(`Tax ID already exists: ${taxId}`)
  }
}

export class InvalidTaxIdError extends ValidationError {
  constructor(taxId: string) {
    super(`Invalid tax ID format: ${taxId}`, 'taxId')
  }
}

export class ClientAttachmentNotFoundError extends NotFoundError {
  constructor(attachmentId: number) {
    super('ClientAttachment', String(attachmentId))
  }
}

export { TaxIdAlreadyExistsError as CnpjAlreadyExistsError }
export { InvalidTaxIdError as InvalidCnpjError }
