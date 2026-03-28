import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core'
import { users } from './auth'
import { drivers, implements_, supplies, vehicles } from './fleet'

export const domainEvents = pgTable(
  'domain_events',
  {
    id: serial('id').primaryKey(),
    eventId: text('event_id').notNull().unique(),
    eventType: text('event_type').notNull(),
    aggregateId: text('aggregate_id').notNull(),
    payload: jsonb('payload').notNull(),
    status: text('status').default('pending').notNull(),
    retryCount: integer('retry_count').default(0).notNull(),
    maxRetries: integer('max_retries').default(3).notNull(),
    eventVersion: integer('event_version').default(1).notNull(),
    lastError: text('last_error'),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('domain_events_event_id_idx').on(table.eventId),
    index('domain_events_event_type_idx').on(table.eventType),
    index('domain_events_aggregate_id_idx').on(table.aggregateId),
    index('domain_events_status_idx').on(table.status),
    index('domain_events_occurred_at_idx').on(table.occurredAt),
    index('domain_events_created_at_idx').on(table.createdAt),
  ]
)

export const deadLetterQueue = pgTable(
  'dead_letter_queue',
  {
    id: serial('id').primaryKey(),
    eventId: text('event_id').notNull().unique(),
    eventName: text('event_name').notNull(),
    aggregateId: text('aggregate_id').notNull(),
    payload: jsonb('payload').notNull(),
    error: text('error').notNull(),
    retryCount: integer('retry_count').default(0).notNull(),
    occurredOn: timestamp('occurred_on', { withTimezone: true }).notNull(),
    failedAt: timestamp('failed_at', { withTimezone: true }).defaultNow().notNull(),
    reprocessedAt: timestamp('reprocessed_at', { withTimezone: true }),
  },
  (table) => [
    index('dlq_event_id_idx').on(table.eventId),
    index('dlq_event_name_idx').on(table.eventName),
    index('dlq_failed_at_idx').on(table.failedAt),
  ]
)

export const activityLogs = pgTable(
  'activity_logs',
  {
    id: serial('id').primaryKey(),
    eventId: text('event_id').notNull().unique(),
    action: text('action').notNull(),
    entity: text('entity').notNull(),
    entityId: text('entity_id'),
    details: jsonb('details'),
    occurredOn: timestamp('occurred_on', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('activity_logs_event_id_idx').on(table.eventId),
    index('activity_logs_action_idx').on(table.action),
    index('activity_logs_entity_idx').on(table.entity),
    index('activity_logs_occurred_on_idx').on(table.occurredOn),
    index('activity_logs_created_at_idx').on(table.createdAt),
  ]
)

export const systemLogs = pgTable(
  'system_logs',
  {
    id: serial('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    action: text('action').notNull(),
    module: text('module').notNull(),
    description: text('description'),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    entityType: text('entity_type'),
    entityId: integer('entity_id'),
    oldValues: jsonb('old_values'),
    newValues: jsonb('new_values'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('system_logs_user_id_idx').on(table.userId),
    index('system_logs_action_idx').on(table.action),
    index('system_logs_module_idx').on(table.module),
    index('system_logs_entity_type_idx').on(table.entityType),
    index('system_logs_created_at_idx').on(table.createdAt),
  ]
)

export const comments = pgTable(
  'comments',
  {
    id: serial('id').primaryKey(),
    text: text('text').notNull(),
    implementId: integer('implement_id').references(() => implements_.id, { onDelete: 'cascade' }),
    vehicleId: integer('vehicle_id').references(() => vehicles.id, { onDelete: 'cascade' }),
    driverId: integer('driver_id').references(() => drivers.id, { onDelete: 'cascade' }),
    supplyId: integer('supply_id').references(() => supplies.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('comments_user_id_idx').on(table.userId),
    index('comments_implement_id_idx').on(table.implementId),
    index('comments_vehicle_id_idx').on(table.vehicleId),
    index('comments_driver_id_idx').on(table.driverId),
    index('comments_supply_id_idx').on(table.supplyId),
  ]
)

export const dashboardRoutes = pgTable(
  'dashboard_routes',
  {
    id: serial('id').primaryKey(),
    origin: text('origin').notNull(),
    destination: text('destination').notNull(),
    company: text('company').notNull(),
    driver: text('driver').notNull(),
    vehiclePlate: text('vehicle_plate').notNull(),
    weightTons: text('weight_tons').notNull(),
    status: text('status').default('Em andamento').notNull(),
    estimatedDuration: text('estimated_duration'),
    observations: text('observations'),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('dashboard_routes_user_id_idx').on(table.userId),
    index('dashboard_routes_status_idx').on(table.status),
  ]
)

export const dashboardContracts = pgTable(
  'dashboard_contracts',
  {
    id: serial('id').primaryKey(),
    clientName: text('client_name').notNull(),
    contractValue: text('contract_value').notNull(),
    monthlyValue: text('monthly_value').notNull(),
    startDate: timestamp('start_date', { withTimezone: true }).notNull(),
    endDate: timestamp('end_date', { withTimezone: true }).notNull(),
    status: text('status').default('Ativo').notNull(),
    profitPercentage: text('profit_percentage').default('0').notNull(),
    description: text('description'),
    observations: text('observations'),
    title: text('title'),
    totalQuantity: numeric('total_quantity', { precision: 10, scale: 2 }).default('0'),
    consumedQuantity: numeric('consumed_quantity', { precision: 10, scale: 2 }).default('0'),
    progressPercentage: integer('progress_percentage').default(0),
    unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).default('0'),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('dashboard_contracts_user_id_idx').on(table.userId),
    index('dashboard_contracts_status_idx').on(table.status),
  ]
)

export const dashboardWasteTypes = pgTable(
  'dashboard_waste_types',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    quantityTons: text('quantity_tons').notNull(),
    collectionDate: timestamp('collection_date', { withTimezone: true }).notNull(),
    location: text('location').notNull(),
    clientName: text('client_name').notNull(),
    colorCode: text('color_code'),
    observations: text('observations'),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('dashboard_waste_types_user_id_idx').on(table.userId),
    index('dashboard_waste_types_collection_date_idx').on(table.collectionDate),
  ]
)

export const dashboardClientLocations = pgTable(
  'dashboard_client_locations',
  {
    id: serial('id').primaryKey(),
    state: text('state').notNull(),
    city: text('city').notNull(),
    clientCount: integer('client_count').default(0).notNull(),
    observations: text('observations'),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('dashboard_client_locations_user_id_idx').on(table.userId),
    index('dashboard_client_locations_state_idx').on(table.state),
  ]
)

export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    type: text('type').notNull(),
    title: text('title').notNull(),
    message: text('message').notNull(),
    entityType: text('entity_type'),
    entityId: text('entity_id'),
    metadata: jsonb('metadata'),
    deduplicationKey: text('deduplication_key').unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('notifications_type_idx').on(table.type),
    index('notifications_entity_type_idx').on(table.entityType),
    index('notifications_created_at_idx').on(table.createdAt),
  ]
)

export const userNotifications = pgTable(
  'user_notifications',
  {
    id: serial('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    notificationId: integer('notification_id')
      .notNull()
      .references(() => notifications.id, { onDelete: 'cascade' }),
    read: boolean('read').default(false).notNull(),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('user_notifications_user_notification_unique').on(table.userId, table.notificationId),
    index('user_notifications_user_id_idx').on(table.userId),
    index('user_notifications_notification_id_idx').on(table.notificationId),
    index('user_notifications_read_idx').on(table.read),
  ]
)
