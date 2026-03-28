import type { DomainEvent } from '@/shared/domain/events/domain-event'
import type { EventBus } from '@/shared/domain/events/event-bus'
import { EventTypes } from '@/shared/domain/events/event-types'
import type { ActivityLogWriterPort } from '../ports/activity-log-writer.port'

export function registerActivityLogHandlers(
  eventBus: EventBus,
  activityLogWriter: ActivityLogWriterPort
) {
  const logActivity = async (event: DomainEvent) => {
    try {
      await activityLogWriter.write(event)
    } catch (error) {
      console.error(
        `[ActivityLogHandler] Failed to log event ${event.eventName} (${event.aggregateId}):`,
        error instanceof Error ? error.message : String(error)
      )
    }
  }

  // Authentication events
  eventBus.subscribe(EventTypes.AUTH_LOGIN, logActivity)
  eventBus.subscribe(EventTypes.AUTH_LOGOUT, logActivity)
  eventBus.subscribe(EventTypes.AUTH_LOGIN_FAILED, logActivity)
  eventBus.subscribe(EventTypes.AUTH_PASSWORD_RESET, logActivity)
  eventBus.subscribe(EventTypes.AUTH_PASSWORD_CHANGED, logActivity)

  // User events
  eventBus.subscribe(EventTypes.USER_CREATED, logActivity)
  eventBus.subscribe(EventTypes.USER_UPDATED, logActivity)
  eventBus.subscribe(EventTypes.USER_DELETED, logActivity)

  // Client events
  eventBus.subscribe(EventTypes.CLIENT_CREATED, logActivity)
  eventBus.subscribe(EventTypes.CLIENT_UPDATED, logActivity)
  eventBus.subscribe(EventTypes.CLIENT_DELETED, logActivity)

  // Supplier events
  eventBus.subscribe(EventTypes.SUPPLIER_CREATED, logActivity)
  eventBus.subscribe(EventTypes.SUPPLIER_UPDATED, logActivity)
  eventBus.subscribe(EventTypes.SUPPLIER_DELETED, logActivity)
  eventBus.subscribe(EventTypes.SUPPLIER_STATUS_CHANGED, logActivity)

  // Contract events
  eventBus.subscribe(EventTypes.CONTRACT_CREATED, logActivity)
  eventBus.subscribe(EventTypes.CONTRACT_UPDATED, logActivity)
  eventBus.subscribe(EventTypes.CONTRACT_DELETED, logActivity)

  // Measurement events
  eventBus.subscribe(EventTypes.MEASUREMENT_CREATED, logActivity)
  eventBus.subscribe(EventTypes.MEASUREMENT_APPROVED, logActivity)
  eventBus.subscribe(EventTypes.MEASUREMENT_UPDATED, logActivity)
  eventBus.subscribe(EventTypes.MEASUREMENT_DELETED, logActivity)

  // Fleet - Vehicle events
  eventBus.subscribe(EventTypes.VEHICLE_CREATED, logActivity)
  eventBus.subscribe(EventTypes.VEHICLE_UPDATED, logActivity)
  eventBus.subscribe(EventTypes.VEHICLE_DELETED, logActivity)

  // Fleet - Driver events
  eventBus.subscribe(EventTypes.DRIVER_CREATED, logActivity)
  eventBus.subscribe(EventTypes.DRIVER_UPDATED, logActivity)
  eventBus.subscribe(EventTypes.DRIVER_DELETED, logActivity)

  // Fleet - Implement events
  eventBus.subscribe(EventTypes.IMPLEMENT_CREATED, logActivity)
  eventBus.subscribe(EventTypes.IMPLEMENT_UPDATED, logActivity)
  eventBus.subscribe(EventTypes.IMPLEMENT_DELETED, logActivity)

  // Incident events
  eventBus.subscribe(EventTypes.INCIDENT_CREATED, logActivity)
  eventBus.subscribe(EventTypes.INCIDENT_UPDATED, logActivity)
  eventBus.subscribe(EventTypes.INCIDENT_DELETED, logActivity)

  // Finance events
  eventBus.subscribe(EventTypes.FINANCE_ACCOUNT_CREATED, logActivity)
  eventBus.subscribe(EventTypes.FINANCE_ACCOUNT_UPDATED, logActivity)
  eventBus.subscribe(EventTypes.FINANCE_ACCOUNT_DELETED, logActivity)
  eventBus.subscribe(EventTypes.FINANCE_ACCOUNT_MARKED_AS_PAID, logActivity)

  // Operation events
  eventBus.subscribe(EventTypes.OPERATION_CREATED, logActivity)
  eventBus.subscribe(EventTypes.OPERATION_UPDATED, logActivity)
  eventBus.subscribe(EventTypes.OPERATION_STARTED, logActivity)
  eventBus.subscribe(EventTypes.OPERATION_COMPLETED, logActivity)
  eventBus.subscribe(EventTypes.OPERATION_CANCELLED, logActivity)
}
