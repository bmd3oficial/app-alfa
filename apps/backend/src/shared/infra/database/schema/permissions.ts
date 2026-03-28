import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import { users } from './auth'

export const permissions = pgTable(
  'permissions',
  {
    id: serial('id').primaryKey(),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    description: text('description'),
    module: text('module').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('permissions_code_idx').on(table.code),
    index('permissions_module_idx').on(table.module),
  ]
)

export const permissionGroups = pgTable(
  'permission_groups',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull().unique(),
    description: text('description'),
    active: boolean('active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index('permission_groups_name_idx').on(table.name)]
)

export const permissionGroupPermissions = pgTable(
  'permission_group_permissions',
  {
    permissionGroupId: integer('permission_group_id')
      .notNull()
      .references(() => permissionGroups.id, { onDelete: 'cascade' }),
    permissionId: integer('permission_id')
      .notNull()
      .references(() => permissions.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.permissionGroupId, table.permissionId] }),
    index('pgp_permission_group_id_idx').on(table.permissionGroupId),
    index('pgp_permission_id_idx').on(table.permissionId),
  ]
)

export const userPermissionGroups = pgTable(
  'user_permission_groups',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    permissionGroupId: integer('permission_group_id')
      .notNull()
      .references(() => permissionGroups.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.permissionGroupId] }),
    index('upg_user_id_idx').on(table.userId),
    index('upg_permission_group_id_idx').on(table.permissionGroupId),
  ]
)
