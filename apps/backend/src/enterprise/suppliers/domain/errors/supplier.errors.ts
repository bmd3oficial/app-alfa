import { ConflictError, NotFoundError, ValidationError } from '@/shared/errors/domain-error'

export class SupplierNotFoundError extends NotFoundError {
  constructor(identifier: number | string) {
    super('Supplier', String(identifier))
  }
}

export class DocumentAlreadyExistsError extends ConflictError {
  constructor(document: string) {
    super(`Document already exists: ${document}`)
  }
}

export class InvalidDocumentError extends ValidationError {
  constructor(document: string) {
    super(`Invalid document format: ${document}`, 'document')
  }
}

export class SupplierContractNotFoundError extends NotFoundError {
  constructor(id: number) {
    super('SupplierContract', String(id))
  }
}

export class SupplierAttachmentNotFoundError extends NotFoundError {
  constructor(id: number) {
    super('SupplierAttachment', String(id))
  }
}
