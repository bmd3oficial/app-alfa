import type { EventBus } from '@/shared/domain/events/event-bus'
import { SupplierNotFoundError } from '../../domain/errors/supplier.errors'
import { createSupplierDeletedEvent } from '../../domain/events/supplier-deleted.event'
import type { SupplierRepository } from '../../domain/supplier.repository'

export interface DeleteSupplierInput {
  supplierId: number
}

export interface DeleteSupplierOutput {
  deleted: boolean
  supplierId: number
}

export class DeleteSupplierUseCase {
  constructor(
    private readonly supplierRepository: SupplierRepository,
    private readonly eventBus: EventBus
  ) {}

  /**
   * Performs a soft delete by setting the supplier status to 'Inativo'.
   */
  async execute(input: DeleteSupplierInput): Promise<DeleteSupplierOutput> {
    const supplier = await this.supplierRepository.findById(input.supplierId)
    if (!supplier) {
      throw new SupplierNotFoundError(input.supplierId)
    }

    const deleted = await this.supplierRepository.softDelete(input.supplierId)

    await this.eventBus.publish(
      createSupplierDeletedEvent({
        supplierId: input.supplierId,
        companyName: supplier.companyName ?? null,
      })
    )

    return {
      deleted,
      supplierId: input.supplierId,
    }
  }
}
