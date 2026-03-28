import type { KurrentDBClient } from '@kurrent/kurrentdb-client'
import { jsonEvent } from '@kurrent/kurrentdb-client'
import { and, eq, lte } from 'drizzle-orm'
import {
  OUTBOX_PROCESSOR_BATCH_SIZE,
  OUTBOX_PROCESSOR_INTERVAL_MS,
} from '@/shared/domain/constants/time'
import { createContextLogger } from '@/shared/infra/logging/logger'
import { outboxDeadLetter, outboxEventsPublished } from '@/shared/infra/metrics/metrics-registry'
import { extractAggregateType } from '@/shared/domain/events/event-types'
import type { Database } from '@/shared/infra/database/connection'
import { deadLetterQueue, domainEvents } from '@/shared/infra/database/schema/system'

interface OutboxProcessorConfig {
  intervalMs?: number
  batchSize?: number
  streamPrefix: string
}

const log = createContextLogger('OutboxProcessor')

export class OutboxProcessor {
  private timer: ReturnType<typeof setInterval> | null = null
  private isProcessing = false
  private readonly intervalMs: number
  private readonly batchSize: number

  constructor(
    private readonly db: Database,
    private readonly kurrentClient: KurrentDBClient,
    private readonly config: OutboxProcessorConfig
  ) {
    this.intervalMs = config.intervalMs ?? OUTBOX_PROCESSOR_INTERVAL_MS
    this.batchSize = config.batchSize ?? OUTBOX_PROCESSOR_BATCH_SIZE
  }

  start(): void {
    if (this.timer) return
    log.info({ intervalMs: this.intervalMs, batchSize: this.batchSize }, 'Started')
    // Process any pending events from previous boot immediately
    this.processPendingEvents().catch(() => {})
    this.timer = setInterval(() => {
      this.processPendingEvents().catch((error) => {
        log.error(
          { err: error instanceof Error ? error.message : String(error) },
          'Unexpected error in interval'
        )
      })
    }, this.intervalMs)
    this.timer.unref()
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
      log.info('Stopped')
    }
  }

  async processPendingEvents(): Promise<number> {
    if (this.isProcessing) return 0
    this.isProcessing = true

    let processedCount = 0
    try {
      const pendingEvents = await this.db
        .select()
        .from(domainEvents)
        .where(
          and(
            eq(domainEvents.status, 'pending'),
            lte(domainEvents.createdAt, new Date(Date.now() - 10_000))
          )
        )
        .orderBy(domainEvents.createdAt)
        .limit(this.batchSize)

      for (const event of pendingEvents) {
        try {
          await this.publishToKurrentDB(event)
          await this.markAsPublished(event.id)
          outboxEventsPublished.inc()
          processedCount++
        } catch (error) {
          await this.handleFailure(event, error)
        }
      }

      if (processedCount > 0) {
        log.info({ processedCount, totalPending: pendingEvents.length }, 'Published pending events')
      }
    } catch (error) {
      log.error(
        { err: error instanceof Error ? error.message : String(error) },
        'Error processing batch'
      )
    } finally {
      this.isProcessing = false
    }
    return processedCount
  }

  private async publishToKurrentDB(event: typeof domainEvents.$inferSelect): Promise<void> {
    let aggregateType: string
    try {
      aggregateType = extractAggregateType(event.eventType)
    } catch {
      // Fall back to simple split if event type doesn't follow convention
      aggregateType = event.eventType.split('.')[0] ?? 'unknown'
    }

    const streamName = `${this.config.streamPrefix}-${aggregateType}-${event.aggregateId}`

    await this.kurrentClient.appendToStream(
      streamName,
      jsonEvent({
        id: event.eventId,
        type: event.eventType,
        data: event.payload as Record<string, unknown>,
        metadata: {
          occurredOn: event.occurredAt.toISOString(),
          aggregateId: event.aggregateId,
          eventVersion: event.eventVersion ?? 1,
          source: 'outbox-processor',
        },
      })
    )
  }

  private async markAsPublished(id: number): Promise<void> {
    await this.db
      .update(domainEvents)
      .set({
        status: 'published',
        processedAt: new Date(),
      })
      .where(eq(domainEvents.id, id))
  }

  private async handleFailure(
    event: typeof domainEvents.$inferSelect,
    error: unknown
  ): Promise<void> {
    const errorMessage = error instanceof Error ? error.message : String(error)
    const newRetryCount = (event.retryCount ?? 0) + 1

    try {
      if (newRetryCount >= event.maxRetries) {
        await this.db.insert(deadLetterQueue).values({
          eventId: event.eventId,
          eventName: event.eventType,
          aggregateId: event.aggregateId,
          payload: event.payload,
          error: errorMessage,
          retryCount: newRetryCount,
          occurredOn: event.occurredAt,
        })

        await this.db
          .update(domainEvents)
          .set({ status: 'dead_letter', lastError: errorMessage, retryCount: newRetryCount })
          .where(eq(domainEvents.id, event.id))

        outboxDeadLetter.inc()
        log.warn({ eventId: event.eventId, retryCount: newRetryCount }, 'Event moved to DLQ')
      } else {
        await this.db
          .update(domainEvents)
          .set({ retryCount: newRetryCount, lastError: errorMessage })
          .where(eq(domainEvents.id, event.id))
      }
    } catch (dbError) {
      log.error(
        { err: dbError instanceof Error ? dbError.message : String(dbError) },
        'Failed to update failure state'
      )
    }
  }
}
