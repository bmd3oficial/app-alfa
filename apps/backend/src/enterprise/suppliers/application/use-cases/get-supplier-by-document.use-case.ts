import { SupplierNotFoundError } from '../../domain/errors/supplier.errors'
import type { Supplier } from '../../domain/supplier.entity'
import type { SupplierRepository } from '../../domain/supplier.repository'
import { normalizeDocument } from '../../domain/value-objects/document.vo'

export interface GetSupplierByDocumentInput {
  document: string
}

export class GetSupplierByDocumentUseCase {
  constructor(private readonly supplierRepository: SupplierRepository) {}

  async execute(input: GetSupplierByDocumentInput): Promise<Supplier> {
    const normalizedDocument = normalizeDocument(input.document)
    const supplier = await this.supplierRepository.findByDocument(normalizedDocument)

    if (!supplier) {
      throw new SupplierNotFoundError(input.document)
    }

    return supplier
  }
}
