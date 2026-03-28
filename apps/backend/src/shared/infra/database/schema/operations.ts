import { index, integer, pgEnum, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'
import { clients } from './clients'
import { contracts } from './contracts'
import { drivers, vehicles } from './fleet'

export const operationStatusEnum = pgEnum('operation_status', [
  'Planejada',
  'Em Andamento',
  'Concluída',
  'Cancelada',
])

export const operations = pgTable(
  'operations',
  {
    id: serial('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description'),
    status: operationStatusEnum('status').default('Planejada').notNull(),
    plannedDate: timestamp('planned_date', { withTimezone: true }).notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    driverId: integer('driver_id').references(() => drivers.id, { onDelete: 'set null' }),
    vehicleId: integer('vehicle_id').references(() => vehicles.id, { onDelete: 'set null' }),
    clientId: integer('client_id').references(() => clients.id, { onDelete: 'set null' }),
    contractId: integer('contract_id').references(() => contracts.id, { onDelete: 'set null' }),
    route: text('route'),
    origin: text('origin'),
    destination: text('destination'),
    notes: text('notes'),
    cancellationReason: text('cancellation_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('operations_status_idx').on(table.status),
    index('operations_planned_date_idx').on(table.plannedDate),
    index('operations_driver_id_idx').on(table.driverId),
    index('operations_vehicle_id_idx').on(table.vehicleId),
    index('operations_client_id_idx').on(table.clientId),
    index('operations_contract_id_idx').on(table.contractId),
  ]
)
