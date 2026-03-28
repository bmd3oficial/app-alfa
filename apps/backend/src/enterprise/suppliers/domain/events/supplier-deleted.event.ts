import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface SupplierDeletedPayload {
  supplierId: number
  companyName: string | null
}

export const SUPPLIER_DELETED_EVENT = 'supplier.deleted'

export function createSupplierDeletedEvent(payload: SupplierDeletedPayload): DomainEvent {
  return createDomainEvent(SUPPLIER_DELETED_EVENT, String(payload.supplierId), payload)
}
