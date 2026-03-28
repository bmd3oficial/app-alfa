import type { DomainEvent } from '@/shared/domain/events/domain-event'

export interface ActivityLogWriterPort {
  write(event: DomainEvent): Promise<void>
}
