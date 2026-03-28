import {
  createPermissionBodySchema,
  listPermissionsQuerySchema,
  permissionIdParamSchema,
  updatePermissionBodySchema,
} from '@alfa/contracts/identity/permissions'
import { Elysia } from 'elysia'
import { permissionGuard } from '@/auth/infra/guards/permission.guard'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import { identityPlugin } from '../../infrastructure/identity.plugin'

export const permissionsController = new Elysia({ prefix: '/permissions' })
  .use(identityPlugin)
  .use(authPlugin)
  .use(permissionGuard)

  .get(
    '/',
    async ({ identity, query }) => {
      const result = await identity.useCases.listPermissions.execute({
        module: query.module,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_permission_groups'],
      query: listPermissionsQuerySchema,
      detail: {
        tags: ['Permissions'],
        summary: 'List all permissions',
        description: 'Returns a list of all available permissions, optionally filtered by module',
      },
    }
  )

  .post(
    '/',
    async ({ identity, body }) => {
      const result = await identity.useCases.createPermission.execute({
        code: body.code,
        name: body.name,
        description: body.description,
        module: body.module,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['manage_permission_groups'],
      body: createPermissionBodySchema,
      detail: {
        tags: ['Permissions'],
        summary: 'Create a new permission',
        description: 'Creates a new permission with the specified code, name, and module',
      },
    }
  )

  .put(
    '/:id',
    async ({ identity, params, body }) => {
      const result = await identity.useCases.updatePermission.execute({
        id: params.id,
        data: {
          code: body.code,
          name: body.name,
          description: body.description,
          module: body.module,
        },
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['manage_permission_groups'],
      params: permissionIdParamSchema,
      body: updatePermissionBodySchema,
      detail: {
        tags: ['Permissions'],
        summary: 'Update a permission',
        description: 'Updates an existing permission by ID',
      },
    }
  )

  .delete(
    '/:id',
    async ({ identity, params }) => {
      const result = await identity.useCases.deletePermission.execute({
        id: params.id,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['manage_permission_groups'],
      params: permissionIdParamSchema,
      detail: {
        tags: ['Permissions'],
        summary: 'Delete a permission',
        description: 'Deletes a permission by ID. Fails if permission is assigned to any groups.',
      },
    }
  )
