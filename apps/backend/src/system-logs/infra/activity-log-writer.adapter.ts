import type { DomainEvent } from '@/shared/domain/events/domain-event'
import type { Database } from '@/shared/infra/database/connection'
import { activityLogs } from '@/shared/infra/database/schema/system'
import type { ActivityLogWriterPort } from '../application/ports/activity-log-writer.port'

export class ActivityLogWriterAdapter implements ActivityLogWriterPort {
  constructor(private readonly db: Database) {}

  async write(event: DomainEvent): Promise<void> {
    await this.db
      .insert(activityLogs)
      .values({
        eventId: event.eventId,
        action: event.eventName,
        entity: event.eventName.split('.')[0] ?? 'unknown',
        entityId: event.aggregateId,
        details: event.payload,
        occurredOn: event.occurredOn,
      })
      .onConflictDoNothing()
  }
}
