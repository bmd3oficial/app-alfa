import {
  createPermissionGroupBodySchema,
  listPermissionGroupsQuerySchema,
  permissionGroupIdParamSchema,
  setGroupPermissionsBodySchema,
  updatePermissionGroupBodySchema,
} from '@alfa/contracts/identity/permission-groups'
import { Elysia } from 'elysia'
import { permissionGuard } from '@/auth/infra/guards/permission.guard'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import { identityPlugin } from '../../infrastructure/identity.plugin'

export const permissionGroupsController = new Elysia({ prefix: '/permission-groups' })
  .use(identityPlugin)
  .use(authPlugin)
  .use(permissionGuard)

  .get(
    '/',
    async ({ identity, query }) => {
      const result = await identity.useCases.listPermissionGroups.execute({
        limit: query.limit,
        offset: query.offset,
        activeOnly: query.activeOnly,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_permission_groups'],
      query: listPermissionGroupsQuerySchema,
      detail: {
        tags: ['Permission Groups'],
        summary: 'List all permission groups',
        description: 'Returns a paginated list of permission groups',
      },
    }
  )

  .get(
    '/:id',
    async ({ identity, params }) => {
      const result = await identity.useCases.getPermissionGroup.execute({
        groupId: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_permission_groups'],
      params: permissionGroupIdParamSchema,
      detail: {
        tags: ['Permission Groups'],
        summary: 'Get permission group by ID',
        description: 'Returns a single permission group with its permissions',
      },
    }
  )

  .post(
    '/',
    async ({ identity, body }) => {
      const result = await identity.useCases.createPermissionGroup.execute(body)

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['create_permission_groups'],
      body: createPermissionGroupBodySchema,
      detail: {
        tags: ['Permission Groups'],
        summary: 'Create a new permission group',
        description: 'Creates a new permission group with the provided data',
      },
    }
  )

  .patch(
    '/:id',
    async ({ identity, params, body }) => {
      const result = await identity.useCases.updatePermissionGroup.execute({
        groupId: Number(params.id),
        data: body,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['update_permission_groups'],
      params: permissionGroupIdParamSchema,
      body: updatePermissionGroupBodySchema,
      detail: {
        tags: ['Permission Groups'],
        summary: 'Update a permission group',
        description: 'Updates permission group data with the provided fields',
      },
    }
  )

  .delete(
    '/:id',
    async ({ identity, params }) => {
      const result = await identity.useCases.deletePermissionGroup.execute({
        groupId: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['delete_permission_groups'],
      params: permissionGroupIdParamSchema,
      detail: {
        tags: ['Permission Groups'],
        summary: 'Delete a permission group',
        description: 'Deletes a permission group by its ID',
      },
    }
  )

  .post(
    '/:id/permissions',
    async ({ identity, params, body }) => {
      const result = await identity.useCases.setGroupPermissions.execute({
        groupId: Number(params.id),
        permissionIds: body.permissionIds,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['update_permission_groups'],
      params: permissionGroupIdParamSchema,
      body: setGroupPermissionsBodySchema,
      detail: {
        tags: ['Permission Groups'],
        summary: 'Set permissions for a group',
        description: 'Replaces all permissions in a group with the provided list',
      },
    }
  )
