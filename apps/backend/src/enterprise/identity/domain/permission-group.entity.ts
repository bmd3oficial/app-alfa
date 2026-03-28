export interface Permission {
  id: number
  code: string
  name: string
  description: string | null
  module: string
  createdAt: Date
}

export interface PermissionGroup {
  id: number
  name: string
  description: string | null
  active: boolean
  createdAt: Date
  updatedAt: Date
}

export interface PermissionGroupWithPermissions extends PermissionGroup {
  permissions: Permission[]
}
