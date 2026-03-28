import { ConflictError, NotFoundError } from '@/shared/errors/domain-error'

export class PermissionGroupNotFoundError extends NotFoundError {
  constructor(id: number | string) {
    super('PermissionGroup', String(id))
  }
}

/**
 * Error thrown when multiple permission groups are not found.
 * Used in batch operations to report all invalid IDs at once.
 */
export class PermissionGroupsNotFoundError extends NotFoundError {
  constructor(public readonly ids: number[]) {
    super('PermissionGroups', ids.join(', '))
  }
}

export class PermissionGroupNameAlreadyExistsError extends ConflictError {
  constructor(name: string) {
    super(`Permission group with name "${name}" already exists`)
  }
}

export class PermissionNotFoundError extends NotFoundError {
  constructor(id: number | string) {
    super('Permission', String(id))
  }
}

/**
 * Error thrown when multiple permissions are not found.
 * Used in batch operations to report all invalid IDs at once.
 */
export class PermissionsNotFoundError extends NotFoundError {
  constructor(public readonly ids: number[]) {
    super('Permissions', ids.join(', '))
  }
}

export class PermissionCodeAlreadyExistsError extends ConflictError {
  constructor(code: string) {
    super(`Permission with code "${code}" already exists`)
  }
}

export class PermissionInUseError extends ConflictError {
  constructor(id: number) {
    super(`Permission with id ${id} cannot be deleted because it is assigned to permission groups`)
  }
}
