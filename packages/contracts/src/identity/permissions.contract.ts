import { t } from 'elysia'
import { createSuccessResponseSchema } from '../shared/http-envelope.contract'

export const permissionIdParamSchema = t.Object({
  id: t.Numeric(),
})

export const listPermissionsQuerySchema = t.Object({
  module: t.Optional(t.String()),
})

export const createPermissionBodySchema = t.Object({
  code: t.String({ minLength: 1, maxLength: 100 } as never),
  name: t.String({ minLength: 1, maxLength: 255 } as never),
  description: t.Optional(t.Nullable(t.String())),
  module: t.String({ minLength: 1, maxLength: 100 } as never),
})

export const updatePermissionBodySchema = t.Object({
  code: t.Optional(t.String({ minLength: 1, maxLength: 100 } as never)),
  name: t.Optional(t.String({ minLength: 1, maxLength: 255 } as never)),
  description: t.Optional(t.Nullable(t.String())),
  module: t.Optional(t.String({ minLength: 1, maxLength: 100 } as never)),
})

export const permissionDtoSchema = t.Object({
  id: t.Numeric(),
  code: t.String(),
  name: t.String(),
  description: t.Nullable(t.String()),
  module: t.String(),
  createdAt: t.String({ format: 'date-time' } as never),
})

export const listPermissionsResponseSchema = createSuccessResponseSchema(t.Array(permissionDtoSchema))
export const createPermissionResponseSchema = createSuccessResponseSchema(permissionDtoSchema)
export const updatePermissionResponseSchema = createSuccessResponseSchema(permissionDtoSchema)
export const deletePermissionResponseSchema = createSuccessResponseSchema(t.Boolean())

export type PermissionIdParam = typeof permissionIdParamSchema.static
export type ListPermissionsQuery = typeof listPermissionsQuerySchema.static
export type CreatePermissionBody = typeof createPermissionBodySchema.static
export type UpdatePermissionBody = typeof updatePermissionBodySchema.static
export type PermissionDto = typeof permissionDtoSchema.static
