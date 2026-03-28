import { t } from 'elysia'
import { createSuccessResponseSchema } from '../shared/http-envelope.contract'
import { permissionDtoSchema } from './permissions.contract'

export const permissionGroupIdParamSchema = t.Object({
  id: t.Numeric(),
})

export const listPermissionGroupsQuerySchema = t.Object({
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Numeric({ minimum: 0 })),
  activeOnly: t.Optional(t.BooleanString()),
})

export const createPermissionGroupBodySchema = t.Object({
  name: t.String({ minLength: 1 } as never),
  description: t.Optional(t.Nullable(t.String())),
})

export const updatePermissionGroupBodySchema = t.Object({
  name: t.Optional(t.String({ minLength: 1 } as never)),
  description: t.Optional(t.Nullable(t.String())),
  active: t.Optional(t.Boolean()),
})

export const setGroupPermissionsBodySchema = t.Object({
  permissionIds: t.Array(t.Numeric()),
})

export const permissionGroupDtoSchema = t.Object({
  id: t.Numeric(),
  name: t.String(),
  description: t.Nullable(t.String()),
  active: t.Boolean(),
  createdAt: t.String({ format: 'date-time' } as never),
  updatedAt: t.String({ format: 'date-time' } as never),
})

export const permissionGroupWithPermissionsDtoSchema = t.Object({
  ...permissionGroupDtoSchema.properties,
  permissions: t.Array(permissionDtoSchema),
})

export const listPermissionGroupsResponseSchema = createSuccessResponseSchema(
  t.Array(permissionGroupDtoSchema)
)
export const getPermissionGroupResponseSchema = createSuccessResponseSchema(
  permissionGroupWithPermissionsDtoSchema
)
export const createPermissionGroupResponseSchema = createSuccessResponseSchema(permissionGroupDtoSchema)
export const updatePermissionGroupResponseSchema = createSuccessResponseSchema(permissionGroupDtoSchema)
export const deletePermissionGroupResponseSchema = createSuccessResponseSchema(t.Boolean())
export const setGroupPermissionsResponseSchema = createSuccessResponseSchema(
  permissionGroupWithPermissionsDtoSchema
)

export type PermissionGroupIdParam = typeof permissionGroupIdParamSchema.static
export type ListPermissionGroupsQuery = typeof listPermissionGroupsQuerySchema.static
export type CreatePermissionGroupBody = typeof createPermissionGroupBodySchema.static
export type UpdatePermissionGroupBody = typeof updatePermissionGroupBodySchema.static
export type SetGroupPermissionsBody = typeof setGroupPermissionsBodySchema.static
export type PermissionGroupDto = typeof permissionGroupDtoSchema.static
export type PermissionGroupWithPermissionsDto = typeof permissionGroupWithPermissionsDtoSchema.static
