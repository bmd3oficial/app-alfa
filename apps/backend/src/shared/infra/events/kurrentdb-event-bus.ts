import type { KurrentDBClient, ResolvedEvent, StreamSubscription } from '@kurrent/kurrentdb-client'
import { jsonEvent, START } from '@kurrent/kurrentdb-client'
import type { DomainEvent } from '@/shared/domain/events/domain-event'
import type { EventHandler, MessageBroker } from '@/shared/domain/events/event-bus'
import { extractAggregateType } from '@/shared/domain/events/event-types'
import { eventUpcasterRegistry } from '@/shared/domain/events/event-upcasters'
import type { Database } from '@/shared/infra/database/connection'
import { deadLetterQueue, domainEvents } from '@/shared/infra/database/schema/system'
import { createContextLogger } from '@/shared/infra/logging/logger'

const log = createContextLogger('KurrentDBEventBus')

interface KurrentDBEventMetadata {
  occurredOn: string
  aggregateId: string
  eventVersion?: number
}

function isValidEventMetadata(metadata: unknown): metadata is KurrentDBEventMetadata {
  if (typeof metadata !== 'object' || metadata === null) {
    return false
  }
  const meta = metadata as Record<string, unknown>
  return typeof meta.occurredOn === 'string' && typeof meta.aggregateId === 'string'
}

function isValidPayload(data: unknown): data is Record<string, unknown> {
  return typeof data === 'object' && data !== null && !Array.isArray(data)
}

function toError(error: unknown): Error {
  if (error instanceof Error) {
    return error
  }
  if (typeof error === 'string') {
    return new Error(error)
  }
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const errorLike = error as { message: unknown }
    return new Error(String(errorLike.message))
  }
  return new Error(String(error))
}

function getErrorMessage(error: unknown): string {
  return toError(error).message
}

interface KurrentDBEventBusConfig {
  streamPrefix: string
  maxRetries: number
  retryDelayMs: number
  handlerMaxRetries?: number
}

export class KurrentDBEventBus implements MessageBroker {
  private handlers: Map<string, Set<EventHandler>> = new Map()
  private subscriptions: Map<string, StreamSubscription> = new Map()
  private processedEvents: Set<string> = new Set()
  private inflightHandlers: Set<Promise<void>> = new Set()
  private readonly MAX_PROCESSED_EVENTS = 10000
  private readonly handlerMaxRetries: number
  private isConnected = false
  private lastPublishFailure: number | null = null
  private readonly HEALTH_FAILURE_WINDOW_MS = 60_000

  constructor(
    private readonly client: KurrentDBClient,
    private readonly config: KurrentDBEventBusConfig,
    private readonly db?: Database
  ) {
    this.handlerMaxRetries = config.handlerMaxRetries ?? 3
  }

  private getStreamName(event: DomainEvent): string {
    const aggregateType = extractAggregateType(event.eventName)
    return `${this.config.streamPrefix}-${aggregateType}-${event.aggregateId}`
  }

  private reconstructDomainEvent(resolvedEvent: ResolvedEvent): DomainEvent {
    const event = resolvedEvent.event
    if (!event) {
      throw new Error('ResolvedEvent has no event')
    }

    const metadata = event.metadata
    if (!isValidEventMetadata(metadata)) {
      throw new Error(
        `Event ${event.id} has invalid metadata: expected { occurredOn: string, aggregateId: string }`
      )
    }

    const occurredOn = new Date(metadata.occurredOn)
    if (isNaN(occurredOn.getTime())) {
      throw new Error(`Event ${event.id} has invalid occurredOn: ${metadata.occurredOn}`)
    }

    const payload = event.data
    if (!isValidPayload(payload)) {
      throw new Error(
        `Event ${event.id} has invalid payload: expected object, got ${typeof payload}`
      )
    }

    let domainEvent: DomainEvent = {
      eventId: event.id,
      eventName: event.type,
      eventVersion: typeof metadata.eventVersion === 'number' ? metadata.eventVersion : 1,
      occurredOn,
      aggregateId: metadata.aggregateId,
      payload,
    }

    // Apply event upcasters to migrate events from older versions to current
    domainEvent = eventUpcasterRegistry.upcastToLatest(domainEvent)

    return domainEvent
  }

  private calculateRetryDelay(attempt: number): number {
    const exponentialDelay = this.config.retryDelayMs * 2 ** attempt
    const jitter = Math.random() * 0.3 * exponentialDelay
    return Math.floor(exponentialDelay + jitter)
  }

  async publish(event: DomainEvent): Promise<void> {
    const streamName = this.getStreamName(event)

    try {
      await this.client.appendToStream(
        streamName,
        jsonEvent({
          id: event.eventId,
          type: event.eventName,
          data: event.payload,
          metadata: {
            occurredOn: event.occurredOn.toISOString(),
            aggregateId: event.aggregateId,
            eventVersion: event.eventVersion,
          },
        })
      )
      this.lastPublishFailure = null
      return
    } catch (error) {
      this.lastPublishFailure = Date.now()
      log.warn(
        { eventName: event.eventName, err: toError(error) },
        'Failed to publish to KurrentDB, saving to outbox'
      )
    }

    await this.saveToOutbox(event)
  }

  private async saveToOutbox(event: DomainEvent): Promise<void> {
    if (!this.db) {
      log.error(
        { eventName: event.eventName },
        'No database connection for outbox fallback — event lost'
      )
      return
    }

    try {
      await this.db.insert(domainEvents).values({
        eventId: event.eventId,
        eventType: event.eventName,
        aggregateId: event.aggregateId,
        payload: event.payload,
        status: 'pending',
        retryCount: 0,
        maxRetries: this.config.maxRetries,
        eventVersion: event.eventVersion ?? 1,
        occurredAt: event.occurredOn,
      })
    } catch (dbError) {
      log.error(
        {
          eventId: event.eventId,
          eventName: event.eventName,
          aggregateId: event.aggregateId,
          err: toError(dbError),
        },
        'Failed to save to outbox'
      )
    }
  }

  async publishAll(events: DomainEvent[]): Promise<void> {
    for (const event of events) {
      await this.publish(event)
    }
  }

  subscribe<T extends DomainEvent>(eventName: string, handler: EventHandler<T>): void {
    const handlers = this.handlers.get(eventName) ?? new Set<EventHandler>()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    handlers.add(handler as unknown as EventHandler)
    this.handlers.set(eventName, handlers)
  }

  unsubscribe(eventName: string, handler: EventHandler): void {
    const handlers = this.handlers.get(eventName)
    if (handlers) {
      handlers.delete(handler)
    }
  }

  async connect(): Promise<void> {
    if (this.isConnected) {
      log.warn('KurrentDB already connected')
      return
    }

    const aggregateTypes = new Set<string>()
    for (const eventName of this.handlers.keys()) {
      const aggregateType = eventName.split('.')[0]
      if (aggregateType) {
        aggregateTypes.add(aggregateType)
      }
    }

    for (const aggregateType of aggregateTypes) {
      const categoryStream = `$ce-${this.config.streamPrefix}-${aggregateType}`

      const subscription = this.client.subscribeToStream(categoryStream, {
        fromRevision: START,
      })

      this.subscriptions.set(aggregateType, subscription)

      log.info({ categoryStream }, 'Subscribed to category stream')

      this.processSubscription(subscription, categoryStream).catch((error) => {
        log.error({ err: error, categoryStream }, 'Fatal subscription error')
      })
    }

    this.isConnected = true
    log.info({ aggregateTypes: Array.from(aggregateTypes) }, 'KurrentDB subscriptions active')
  }

  private async executeHandlerWithRetry(handler: EventHandler, event: DomainEvent): Promise<void> {
    for (let attempt = 0; attempt <= this.handlerMaxRetries; attempt++) {
      try {
        await handler(event)
        return
      } catch (error) {
        log.error(
          {
            err: toError(error),
            eventName: event.eventName,
            attempt: attempt + 1,
            maxAttempts: this.handlerMaxRetries + 1,
          },
          'Handler failed for event'
        )

        if (attempt < this.handlerMaxRetries) {
          const delay = this.calculateRetryDelay(attempt)
          log.info({ delayMs: delay }, 'Retrying handler')
          await new Promise((resolve) => setTimeout(resolve, delay))
        } else if (this.db) {
          try {
            await this.db
              .insert(deadLetterQueue)
              .values({
                eventId: event.eventId,
                eventName: event.eventName,
                aggregateId: event.aggregateId,
                payload: event.payload,
                error: getErrorMessage(error),
                retryCount: this.handlerMaxRetries + 1,
                occurredOn: event.occurredOn,
              })
              .onConflictDoNothing()

            log.error({ eventId: event.eventId }, 'Event moved to dead letter queue')
          } catch (dlqError) {
            log.error({ err: toError(dlqError) }, 'Failed to write to DLQ')
          }
        }
      }
    }
  }

  private async executeHandlers(
    domainEvent: DomainEvent,
    handlers: Set<EventHandler>
  ): Promise<void> {
    const handlerPromises = Array.from(handlers).map((handler) => {
      const promise = this.executeHandlerWithRetry(handler, domainEvent).finally(() => {
        this.inflightHandlers.delete(promise)
      })

      this.inflightHandlers.add(promise)
      return promise
    })

    const results = await Promise.allSettled(handlerPromises)

    const failures = results.filter((r) => r.status === 'rejected')
    if (failures.length > 0) {
      log.warn(
        {
          failedCount: failures.length,
          totalCount: results.length,
          eventName: domainEvent.eventName,
        },
        'Handlers failed for event after retries'
      )
    }
  }

  private async processSubscription(
    subscription: StreamSubscription,
    categoryStream: string
  ): Promise<void> {
    try {
      for await (const resolvedEvent of subscription) {
        if (!resolvedEvent.event) continue

        const eventId = resolvedEvent.event.id

        if (this.processedEvents.has(eventId)) {
          log.debug({ eventId }, 'Skipping duplicate event')
          continue
        }

        const eventName = resolvedEvent.event.type
        const eventHandlers = this.handlers.get(eventName)

        if (!eventHandlers || eventHandlers.size === 0) {
          continue
        }

        try {
          const domainEvent = this.reconstructDomainEvent(resolvedEvent)

          await this.executeHandlers(domainEvent, eventHandlers)

          this.processedEvents.add(eventId)

          if (this.processedEvents.size > this.MAX_PROCESSED_EVENTS) {
            const firstEventId = this.processedEvents.values().next().value
            if (firstEventId) {
              this.processedEvents.delete(firstEventId)
            }
          }
        } catch (error) {
          log.error({ err: toError(error), eventName }, 'Error processing event')
        }
      }
    } catch (error) {
      log.error({ err: toError(error), categoryStream }, 'Subscription error')
    }
  }

  async waitForHandlersToComplete(options: { timeoutMs: number }): Promise<void> {
    const startTime = Date.now()

    while (this.inflightHandlers.size > 0) {
      if (Date.now() - startTime > options.timeoutMs) {
        log.warn({ inflightCount: this.inflightHandlers.size }, 'Timeout waiting for handlers')
        break
      }

      log.info({ inflightCount: this.inflightHandlers.size }, 'Waiting for handlers to complete')

      await Promise.race([
        Promise.allSettled(Array.from(this.inflightHandlers)),
        new Promise((resolve) => setTimeout(resolve, 1000)),
      ])
    }
  }

  isHealthy(): boolean {
    if (!this.isConnected || this.subscriptions.size === 0) return false
    if (
      this.lastPublishFailure !== null &&
      Date.now() - this.lastPublishFailure < this.HEALTH_FAILURE_WINDOW_MS
    ) {
      return false
    }
    return true
  }

  async disconnect(): Promise<void> {
    if (!this.isConnected) {
      return
    }

    log.info('Disconnecting KurrentDB subscriptions')

    for (const [aggregateType] of this.subscriptions) {
      try {
        log.info({ aggregateType }, 'Unsubscribed')
      } catch (error) {
        log.error({ err: toError(error), aggregateType }, 'Error unsubscribing')
      }
    }

    this.subscriptions.clear()
    this.isConnected = false

    log.info('KurrentDB subscriptions disconnected')
  }
}
