import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface SupplierUpdatedPayload {
  supplierId: number
  changes: Record<string, unknown>
}

export const SUPPLIER_UPDATED_EVENT = 'supplier.updated'

export function createSupplierUpdatedEvent(payload: SupplierUpdatedPayload): DomainEvent {
  return createDomainEvent(SUPPLIER_UPDATED_EVENT, String(payload.supplierId), payload)
}
