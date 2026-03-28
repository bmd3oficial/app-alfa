import { t } from 'elysia'
import { createSuccessResponseSchema } from '../shared/http-envelope.contract'

export const userIdParamSchema = t.Object({
  id: t.String(),
})

export const userGroupParamsSchema = t.Object({
  id: t.String(),
  groupId: t.Numeric(),
})

export const listUsersQuerySchema = t.Object({
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Numeric({ minimum: 0 })),
})

export const createUserBodySchema = t.Object({
  name: t.String({ minLength: 1 } as never),
  email: t.String({ format: 'email' } as never),
  emailVerified: t.Optional(t.Boolean()),
  image: t.Optional(t.Nullable(t.String())),
})

export const updateUserBodySchema = t.Object({
  name: t.Optional(t.String({ minLength: 1 } as never)),
  email: t.Optional(t.String({ format: 'email' } as never)),
  image: t.Optional(t.Nullable(t.String())),
})

export const assignUserToGroupsBodySchema = t.Object({
  groupIds: t.Array(t.Numeric()),
})

export const identityUserDtoSchema = t.Object({
  id: t.String(),
  name: t.String(),
  email: t.String({ format: 'email' } as never),
  emailVerified: t.Boolean(),
  image: t.Nullable(t.String()),
  createdAt: t.String({ format: 'date-time' } as never),
  updatedAt: t.String({ format: 'date-time' } as never),
})

export const permissionGroupSummaryDtoSchema = t.Object({
  id: t.Numeric(),
  name: t.String(),
  description: t.Nullable(t.String()),
  active: t.Boolean(),
  createdAt: t.String({ format: 'date-time' } as never),
  updatedAt: t.String({ format: 'date-time' } as never),
})

export const assignUserToGroupsResultDtoSchema = t.Object({
  userId: t.String(),
  groups: t.Array(permissionGroupSummaryDtoSchema),
})

export const removeUserFromGroupResultDtoSchema = t.Object({
  removed: t.Boolean(),
  userId: t.String(),
  groupId: t.Numeric(),
})

export const listUsersResponseSchema = createSuccessResponseSchema(t.Array(identityUserDtoSchema))
export const getUserResponseSchema = createSuccessResponseSchema(identityUserDtoSchema)
export const createUserResponseSchema = createSuccessResponseSchema(identityUserDtoSchema)
export const updateUserResponseSchema = createSuccessResponseSchema(identityUserDtoSchema)
export const deleteUserResponseSchema = createSuccessResponseSchema(t.Boolean())
export const listUserGroupsResponseSchema = createSuccessResponseSchema(
  t.Array(permissionGroupSummaryDtoSchema)
)
export const assignUserToGroupsResponseSchema = createSuccessResponseSchema(
  assignUserToGroupsResultDtoSchema
)
export const removeUserFromGroupResponseSchema = createSuccessResponseSchema(
  removeUserFromGroupResultDtoSchema
)

export type UserIdParam = typeof userIdParamSchema.static
export type UserGroupParams = typeof userGroupParamsSchema.static
export type ListUsersQuery = typeof listUsersQuerySchema.static
export type CreateUserBody = typeof createUserBodySchema.static
export type UpdateUserBody = typeof updateUserBodySchema.static
export type AssignUserToGroupsBody = typeof assignUserToGroupsBodySchema.static
export type IdentityUserDto = typeof identityUserDtoSchema.static
export type PermissionGroupSummaryDto = typeof permissionGroupSummaryDtoSchema.static
export type AssignUserToGroupsResultDto = typeof assignUserToGroupsResultDtoSchema.static
export type RemoveUserFromGroupResultDto = typeof removeUserFromGroupResultDtoSchema.static
