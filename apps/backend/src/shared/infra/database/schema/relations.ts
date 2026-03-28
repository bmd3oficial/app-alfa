import { relations } from 'drizzle-orm'

// --- auth.ts tables ---
import { authAccounts, sessions, users } from './auth'
// --- clients.ts tables ---
import { clientAttachments, clientExtraContacts, clients } from './clients'
// --- contracts.ts tables ---
import { contractAttachments, contracts } from './contracts'
// --- finance.ts tables ---
import {
  accountAttachments,
  accounts,
  bankAccounts,
  costCenters,
  installments,
  paymentMethods,
  transactionAttachments,
  transactions,
} from './finance'
// --- fleet.ts tables ---
import {
  driverAttachments,
  drivers,
  implementAttachments,
  implements_,
  supplies,
  supplyAttachments,
  vehicleAttachments,
  vehicles,
} from './fleet'
// --- incidents.ts tables ---
import { incidentAttachments, incidents } from './incidents'
// --- measurements.ts tables ---
import { measurementAttachments, measurements } from './measurements'

// --- operations.ts tables ---
import { operations } from './operations'
// --- permissions.ts tables ---
import {
  permissionGroupPermissions,
  permissionGroups,
  permissions,
  userPermissionGroups,
} from './permissions'
// --- suppliers.ts tables ---
import {
  supplierAttachments,
  supplierContractAttachments,
  supplierContracts,
  supplierExtraContacts,
  suppliers,
} from './suppliers'

// --- system.ts tables ---
import {
  comments,
  dashboardClientLocations,
  dashboardContracts,
  dashboardRoutes,
  dashboardWasteTypes,
  notifications,
  systemLogs,
  userNotifications,
} from './system'

// ============================================================
// Auth
// ============================================================

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  authAccounts: many(authAccounts),
  userPermissionGroups: many(userPermissionGroups),
  contracts: many(contracts),
  measurements: many(measurements),
  accounts: many(accounts),
  transactions: many(transactions),
  incidents: many(incidents),
  systemLogs: many(systemLogs),
  comments: many(comments),
  dashboardRoutes: many(dashboardRoutes),
  dashboardContracts: many(dashboardContracts),
  dashboardWasteTypes: many(dashboardWasteTypes),
  dashboardClientLocations: many(dashboardClientLocations),
  userNotifications: many(userNotifications),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}))

export const authAccountsRelations = relations(authAccounts, ({ one }) => ({
  user: one(users, {
    fields: [authAccounts.userId],
    references: [users.id],
  }),
}))

// ============================================================
// Permissions
// ============================================================

export const permissionGroupsRelations = relations(permissionGroups, ({ many }) => ({
  permissionGroupPermissions: many(permissionGroupPermissions),
  userPermissionGroups: many(userPermissionGroups),
}))

export const permissionsRelations = relations(permissions, ({ many }) => ({
  permissionGroupPermissions: many(permissionGroupPermissions),
}))

export const permissionGroupPermissionsRelations = relations(
  permissionGroupPermissions,
  ({ one }) => ({
    permissionGroup: one(permissionGroups, {
      fields: [permissionGroupPermissions.permissionGroupId],
      references: [permissionGroups.id],
    }),
    permission: one(permissions, {
      fields: [permissionGroupPermissions.permissionId],
      references: [permissions.id],
    }),
  })
)

export const userPermissionGroupsRelations = relations(userPermissionGroups, ({ one }) => ({
  user: one(users, {
    fields: [userPermissionGroups.userId],
    references: [users.id],
  }),
  permissionGroup: one(permissionGroups, {
    fields: [userPermissionGroups.permissionGroupId],
    references: [permissionGroups.id],
  }),
}))

// ============================================================
// Clients
// ============================================================

export const clientsRelations = relations(clients, ({ many }) => ({
  extraContacts: many(clientExtraContacts),
  attachments: many(clientAttachments),
  contracts: many(contracts),
  operations: many(operations),
}))

export const clientExtraContactsRelations = relations(clientExtraContacts, ({ one }) => ({
  client: one(clients, {
    fields: [clientExtraContacts.clientId],
    references: [clients.id],
  }),
}))

export const clientAttachmentsRelations = relations(clientAttachments, ({ one }) => ({
  client: one(clients, {
    fields: [clientAttachments.clientId],
    references: [clients.id],
  }),
}))

// ============================================================
// Suppliers
// ============================================================

export const suppliersRelations = relations(suppliers, ({ many }) => ({
  extraContacts: many(supplierExtraContacts),
  attachments: many(supplierAttachments),
  supplierContracts: many(supplierContracts),
}))

export const supplierExtraContactsRelations = relations(supplierExtraContacts, ({ one }) => ({
  supplier: one(suppliers, {
    fields: [supplierExtraContacts.supplierId],
    references: [suppliers.id],
  }),
}))

export const supplierAttachmentsRelations = relations(supplierAttachments, ({ one }) => ({
  supplier: one(suppliers, {
    fields: [supplierAttachments.supplierId],
    references: [suppliers.id],
  }),
}))

export const supplierContractsRelations = relations(supplierContracts, ({ one, many }) => ({
  supplier: one(suppliers, {
    fields: [supplierContracts.supplierId],
    references: [suppliers.id],
  }),
  attachments: many(supplierContractAttachments),
}))

export const supplierContractAttachmentsRelations = relations(
  supplierContractAttachments,
  ({ one }) => ({
    supplierContract: one(supplierContracts, {
      fields: [supplierContractAttachments.contractId],
      references: [supplierContracts.id],
    }),
  })
)

// ============================================================
// Contracts
// ============================================================

export const contractsRelations = relations(contracts, ({ one, many }) => ({
  client: one(clients, {
    fields: [contracts.clientId],
    references: [clients.id],
  }),
  user: one(users, {
    fields: [contracts.userId],
    references: [users.id],
  }),
  attachments: many(contractAttachments),
  measurements: many(measurements),
  operations: many(operations),
}))

export const contractAttachmentsRelations = relations(contractAttachments, ({ one }) => ({
  contract: one(contracts, {
    fields: [contractAttachments.contractId],
    references: [contracts.id],
  }),
}))

// ============================================================
// Measurements
// ============================================================

export const measurementsRelations = relations(measurements, ({ one, many }) => ({
  contract: one(contracts, {
    fields: [measurements.contractId],
    references: [contracts.id],
  }),
  user: one(users, {
    fields: [measurements.userId],
    references: [users.id],
  }),
  driver: one(drivers, {
    fields: [measurements.driverId],
    references: [drivers.id],
  }),
  attachments: many(measurementAttachments),
}))

export const measurementAttachmentsRelations = relations(measurementAttachments, ({ one }) => ({
  measurement: one(measurements, {
    fields: [measurementAttachments.measurementId],
    references: [measurements.id],
  }),
}))

// ============================================================
// Fleet
// ============================================================

export const vehiclesRelations = relations(vehicles, ({ many }) => ({
  attachments: many(vehicleAttachments),
  implements: many(implements_),
  operations: many(operations),
  comments: many(comments),
}))

export const vehicleAttachmentsRelations = relations(vehicleAttachments, ({ one }) => ({
  vehicle: one(vehicles, {
    fields: [vehicleAttachments.vehicleId],
    references: [vehicles.id],
  }),
}))

export const driversRelations = relations(drivers, ({ many }) => ({
  attachments: many(driverAttachments),
  operations: many(operations),
  comments: many(comments),
  measurements: many(measurements),
}))

export const driverAttachmentsRelations = relations(driverAttachments, ({ one }) => ({
  driver: one(drivers, {
    fields: [driverAttachments.driverId],
    references: [drivers.id],
  }),
}))

export const implementsRelations = relations(implements_, ({ one, many }) => ({
  vehicle: one(vehicles, {
    fields: [implements_.veiculoId],
    references: [vehicles.id],
  }),
  attachments: many(implementAttachments),
  comments: many(comments),
}))

export const implementAttachmentsRelations = relations(implementAttachments, ({ one }) => ({
  implement: one(implements_, {
    fields: [implementAttachments.implementId],
    references: [implements_.id],
  }),
}))

export const suppliesRelations = relations(supplies, ({ many }) => ({
  attachments: many(supplyAttachments),
  comments: many(comments),
}))

export const supplyAttachmentsRelations = relations(supplyAttachments, ({ one }) => ({
  supply: one(supplies, {
    fields: [supplyAttachments.supplyId],
    references: [supplies.id],
  }),
}))

// ============================================================
// Operations
// ============================================================

export const operationsRelations = relations(operations, ({ one }) => ({
  driver: one(drivers, {
    fields: [operations.driverId],
    references: [drivers.id],
  }),
  vehicle: one(vehicles, {
    fields: [operations.vehicleId],
    references: [vehicles.id],
  }),
  client: one(clients, {
    fields: [operations.clientId],
    references: [clients.id],
  }),
  contract: one(contracts, {
    fields: [operations.contractId],
    references: [contracts.id],
  }),
}))

// ============================================================
// Finance
// ============================================================

export const accountsRelations = relations(accounts, ({ one, many }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
  attachments: many(accountAttachments),
}))

export const accountAttachmentsRelations = relations(accountAttachments, ({ one }) => ({
  account: one(accounts, {
    fields: [accountAttachments.accountId],
    references: [accounts.id],
  }),
}))

export const transactionsRelations = relations(transactions, ({ one, many }) => ({
  user: one(users, {
    fields: [transactions.userId],
    references: [users.id],
  }),
  paymentMethod: one(paymentMethods, {
    fields: [transactions.paymentMethodId],
    references: [paymentMethods.id],
  }),
  bankAccount: one(bankAccounts, {
    fields: [transactions.bankAccountId],
    references: [bankAccounts.id],
  }),
  costCenter: one(costCenters, {
    fields: [transactions.costCenterId],
    references: [costCenters.id],
  }),
  attachments: many(transactionAttachments),
  installments: many(installments),
}))

export const transactionAttachmentsRelations = relations(transactionAttachments, ({ one }) => ({
  transaction: one(transactions, {
    fields: [transactionAttachments.transactionId],
    references: [transactions.id],
  }),
}))

export const installmentsRelations = relations(installments, ({ one }) => ({
  transaction: one(transactions, {
    fields: [installments.transactionId],
    references: [transactions.id],
  }),
}))

export const paymentMethodsRelations = relations(paymentMethods, ({ many }) => ({
  transactions: many(transactions),
}))

export const bankAccountsRelations = relations(bankAccounts, ({ many }) => ({
  transactions: many(transactions),
}))

export const costCentersRelations = relations(costCenters, ({ many }) => ({
  transactions: many(transactions),
}))

// ============================================================
// Incidents
// ============================================================

export const incidentsRelations = relations(incidents, ({ one, many }) => ({
  user: one(users, {
    fields: [incidents.userId],
    references: [users.id],
  }),
  attachments: many(incidentAttachments),
}))

export const incidentAttachmentsRelations = relations(incidentAttachments, ({ one }) => ({
  incident: one(incidents, {
    fields: [incidentAttachments.incidentId],
    references: [incidents.id],
  }),
}))

// ============================================================
// System
// ============================================================

export const systemLogsRelations = relations(systemLogs, ({ one }) => ({
  user: one(users, {
    fields: [systemLogs.userId],
    references: [users.id],
  }),
}))

export const commentsRelations = relations(comments, ({ one }) => ({
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
  implement: one(implements_, {
    fields: [comments.implementId],
    references: [implements_.id],
  }),
  vehicle: one(vehicles, {
    fields: [comments.vehicleId],
    references: [vehicles.id],
  }),
  driver: one(drivers, {
    fields: [comments.driverId],
    references: [drivers.id],
  }),
  supply: one(supplies, {
    fields: [comments.supplyId],
    references: [supplies.id],
  }),
}))

export const dashboardRoutesRelations = relations(dashboardRoutes, ({ one }) => ({
  user: one(users, {
    fields: [dashboardRoutes.userId],
    references: [users.id],
  }),
}))

export const dashboardContractsRelations = relations(dashboardContracts, ({ one }) => ({
  user: one(users, {
    fields: [dashboardContracts.userId],
    references: [users.id],
  }),
}))

export const dashboardWasteTypesRelations = relations(dashboardWasteTypes, ({ one }) => ({
  user: one(users, {
    fields: [dashboardWasteTypes.userId],
    references: [users.id],
  }),
}))

export const dashboardClientLocationsRelations = relations(dashboardClientLocations, ({ one }) => ({
  user: one(users, {
    fields: [dashboardClientLocations.userId],
    references: [users.id],
  }),
}))

// ============================================================
// Notifications
// ============================================================

export const notificationsRelations = relations(notifications, ({ many }) => ({
  userNotifications: many(userNotifications),
}))

export const userNotificationsRelations = relations(userNotifications, ({ one }) => ({
  user: one(users, {
    fields: [userNotifications.userId],
    references: [users.id],
  }),
  notification: one(notifications, {
    fields: [userNotifications.notificationId],
    references: [notifications.id],
  }),
}))
