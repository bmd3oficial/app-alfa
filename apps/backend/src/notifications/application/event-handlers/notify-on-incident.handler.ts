import type { IncidentCreatedPayload } from '@/enterprise/incidents/domain/events/incident.events'
import type { DomainEvent } from '@/shared/domain/events/domain-event'
import type { EventBus } from '@/shared/domain/events/event-bus'
import { EventTypes } from '@/shared/domain/events/event-types'
import type { CreateNotificationUseCase } from '../use-cases/create-notification.use-case'

export type GetUsersByPermissionFn = (permissionCode: string) => Promise<string[]>

export function registerIncidentNotificationHandler(
  eventBus: EventBus,
  createNotificationUseCase: CreateNotificationUseCase,
  getUsersByPermission: GetUsersByPermissionFn
) {
  eventBus.subscribe(EventTypes.INCIDENT_CREATED, async (event: DomainEvent) => {
    const payload = event.payload as unknown as IncidentCreatedPayload

    try {
      const targetUserIds = await getUsersByPermission('view_incidents')
      if (targetUserIds.length === 0) return

      await createNotificationUseCase.execute({
        type: 'incident_created',
        title: 'Nova ocorrência registrada',
        message: `Ocorrência #${payload.incidentId} (${payload.incidentType}) registrada por ${payload.driver} em ${payload.location}.`,
        entityType: 'incident',
        entityId: payload.incidentId.toString(),
        metadata: {
          incidentType: payload.incidentType,
          driver: payload.driver,
          location: payload.location,
          value: payload.value,
        },
        targetUserIds,
      })
    } catch (error) {
      console.error(
        `[IncidentNotificationHandler] Failed to create notification for incident ${payload.incidentId}:`,
        error instanceof Error ? error.message : String(error)
      )
    }
  })
}
