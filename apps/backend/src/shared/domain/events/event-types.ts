export const AggregateTypes = {
  AUTH: 'auth',
  USER: 'user',
  CLIENT: 'client',
  CONTRACT: 'contract',
  MEASUREMENT: 'measurement',
  FINANCE: 'finance',
  FLEET: 'fleet',
  VEHICLE: 'vehicle',
  DRIVER: 'driver',
  IMPLEMENT: 'implement',
  INCIDENT: 'incident',
  OPERATION: 'operation',
  SUPPLIER: 'supplier',
} as const

export type AggregateType = (typeof AggregateTypes)[keyof typeof AggregateTypes]

export const EventTypes = {
  AUTH_LOGIN: 'auth.login',
  AUTH_LOGOUT: 'auth.logout',
  AUTH_LOGIN_FAILED: 'auth.login_failed',
  AUTH_PASSWORD_RESET: 'auth.password_reset',
  AUTH_PASSWORD_CHANGED: 'auth.password_changed',

  USER_CREATED: 'user.created',
  USER_UPDATED: 'user.updated',
  USER_DELETED: 'user.deleted',

  CLIENT_CREATED: 'client.created',
  CLIENT_UPDATED: 'client.updated',
  CLIENT_DELETED: 'client.deleted',

  SUPPLIER_CREATED: 'supplier.created',
  SUPPLIER_UPDATED: 'supplier.updated',
  SUPPLIER_DELETED: 'supplier.deleted',
  SUPPLIER_STATUS_CHANGED: 'supplier.status_changed',

  CONTRACT_CREATED: 'contract.created',
  CONTRACT_UPDATED: 'contract.updated',
  CONTRACT_DELETED: 'contract.deleted',

  MEASUREMENT_CREATED: 'measurement.created',
  MEASUREMENT_APPROVED: 'measurement.approved',
  MEASUREMENT_UPDATED: 'measurement.updated',
  MEASUREMENT_DELETED: 'measurement.deleted',

  INCIDENT_CREATED: 'incident.created',
  INCIDENT_UPDATED: 'incident.updated',
  INCIDENT_DELETED: 'incident.deleted',

  FINANCE_ACCOUNT_CREATED: 'finance.account_created',
  FINANCE_ACCOUNT_UPDATED: 'finance.account_updated',
  FINANCE_ACCOUNT_DELETED: 'finance.account_deleted',
  FINANCE_ACCOUNT_MARKED_AS_PAID: 'finance.account_marked_as_paid',

  VEHICLE_CREATED: 'vehicle.created',
  VEHICLE_UPDATED: 'vehicle.updated',
  VEHICLE_DELETED: 'vehicle.deleted',

  DRIVER_CREATED: 'driver.created',
  DRIVER_UPDATED: 'driver.updated',
  DRIVER_DELETED: 'driver.deleted',

  IMPLEMENT_CREATED: 'implement.created',
  IMPLEMENT_UPDATED: 'implement.updated',
  IMPLEMENT_DELETED: 'implement.deleted',

  OPERATION_CREATED: 'operation.created',
  OPERATION_UPDATED: 'operation.updated',
  OPERATION_STARTED: 'operation.started',
  OPERATION_COMPLETED: 'operation.completed',
  OPERATION_CANCELLED: 'operation.cancelled',
} as const

export type EventType = (typeof EventTypes)[keyof typeof EventTypes]

const validAggregateTypes: Set<string> = new Set(Object.values(AggregateTypes))

function isValidAggregateType(value: string): value is AggregateType {
  return validAggregateTypes.has(value)
}

export function extractAggregateType(eventName: string): AggregateType {
  const parts = eventName.split('.')
  if (parts.length !== 2 || !parts[0]) {
    throw new Error(`Invalid event name format: ${eventName}. Expected: 'aggregate.action'`)
  }

  const aggregateType = parts[0]

  if (!isValidAggregateType(aggregateType)) {
    throw new Error(
      `Invalid aggregate type: ${aggregateType}. Valid types: ${Array.from(validAggregateTypes).join(', ')}`
    )
  }

  return aggregateType
}
