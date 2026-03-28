import type { CreateAccountUseCase } from '@/enterprise/finance/application/use-cases/create-account.use-case'
import type { DomainEvent } from '@/shared/domain/events/domain-event'
import type { EventBus } from '@/shared/domain/events/event-bus'
import { EventTypes } from '@/shared/domain/events/event-types'
import type { IncidentCreatedPayload } from '../../domain/events/incident.events'

/**
 * Event handler that automatically creates a Finance account (payable)
 * when an incident is created with a value > 0.
 *
 * This mirrors the legacy FastAPI behavior in `ocorrencias.py` where
 * creating an incident with a value automatically generates a financial
 * account entry of type "pagar" (payable).
 */
export function registerIncidentFinanceHandler(
  eventBus: EventBus,
  createAccountUseCase: CreateAccountUseCase
) {
  eventBus.subscribe(EventTypes.INCIDENT_CREATED, async (event: DomainEvent) => {
    const payload = event.payload as unknown as IncidentCreatedPayload

    // Only create finance account if incident has a value > 0
    if (!payload.value || parseFloat(payload.value) <= 0) {
      return
    }

    // Calculate due date: 30 days from now (matching legacy behavior)
    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + 30)

    try {
      const account = await createAccountUseCase.execute({
        transactionType: 'Custo Operacional',
        responsible: payload.driver,
        value: payload.value,
        dueDate: dueDate.toISOString(),
        provider: `Ocorrencia: ${payload.incidentType}`,
        accountType: 'pagar',
        description: `Custo da ocorrencia #${payload.incidentId}: ${payload.description || payload.incidentType}`,
        category: 'Operacional',
        referenceNumber: `OC-${payload.incidentId}`,
        userId: payload.userId,
      })

      console.log(
        `Finance account ${account.id} created for incident ${payload.incidentId} (value: ${payload.value})`
      )
    } catch (error) {
      // Log error but don't fail - matching legacy behavior where
      // incident creation succeeds even if account creation fails
      console.error(
        `Warning: Failed to create financial account for incident ${payload.incidentId}:`,
        error
      )
    }
  })
}
