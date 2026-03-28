import {
  assignUserToGroupsBodySchema,
  createUserBodySchema,
  listUsersQuerySchema,
  updateUserBodySchema,
  userGroupParamsSchema,
  userIdParamSchema,
} from '@alfa/contracts/identity/users'
import { Elysia } from 'elysia'
import { permissionGuard } from '@/auth/infra/guards/permission.guard'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import { identityPlugin } from '../../infrastructure/identity.plugin'

export const usersController = new Elysia({ prefix: '/users' })
  .use(identityPlugin)
  .use(authPlugin)
  .use(permissionGuard)

  .get(
    '/',
    async ({ identity, query }) => {
      const result = await identity.useCases.listUsers.execute({
        limit: query.limit,
        offset: query.offset,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_users'],
      query: listUsersQuerySchema,
      detail: {
        tags: ['Users'],
        summary: 'List all users',
        description: 'Returns a paginated list of users',
      },
    }
  )

  .get(
    '/me',
    async ({ user }) => {
      return { success: true, data: user }
    },
    {
      requireAuth: true,
      detail: {
        tags: ['Users'],
        summary: 'Get current user',
        description: 'Returns the authenticated user profile',
      },
    }
  )

  .get(
    '/:id',
    async ({ identity, params }) => {
      const result = await identity.useCases.getUser.execute({ userId: params.id })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_users'],
      params: userIdParamSchema,
      detail: {
        tags: ['Users'],
        summary: 'Get user by ID',
        description: 'Returns a single user by their ID',
      },
    }
  )

  .post(
    '/',
    async ({ identity, body }) => {
      const result = await identity.useCases.createUser.execute(body)

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['create_users'],
      body: createUserBodySchema,
      detail: {
        tags: ['Users'],
        summary: 'Create a new user',
        description: 'Creates a new user with the provided data',
      },
    }
  )

  .patch(
    '/:id',
    async ({ identity, params, body }) => {
      const result = await identity.useCases.updateUser.execute({
        userId: params.id,
        data: body,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['update_users'],
      params: userIdParamSchema,
      body: updateUserBodySchema,
      detail: {
        tags: ['Users'],
        summary: 'Update a user',
        description: 'Updates user data with the provided fields',
      },
    }
  )

  .delete(
    '/:id',
    async ({ identity, params }) => {
      const result = await identity.useCases.deleteUser.execute({ userId: params.id })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['delete_users'],
      params: userIdParamSchema,
      detail: {
        tags: ['Users'],
        summary: 'Delete a user',
        description: 'Deletes a user by their ID',
      },
    }
  )

  .get(
    '/:id/groups',
    async ({ identity, params }) => {
      const result = await identity.useCases.listUserGroups.execute({ userId: params.id })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_users'],
      params: userIdParamSchema,
      detail: {
        tags: ['Users'],
        summary: 'List user groups',
        description: 'Returns all permission groups that the user belongs to',
      },
    }
  )

  .post(
    '/:id/groups',
    async ({ identity, params, body }) => {
      const result = await identity.useCases.assignUserToGroups.execute({
        userId: params.id,
        groupIds: body.groupIds,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['update_users'],
      params: userIdParamSchema,
      body: assignUserToGroupsBodySchema,
      detail: {
        tags: ['Users'],
        summary: 'Assign user to groups',
        description: 'Replaces all group associations for a user with the provided list',
      },
    }
  )

  .delete(
    '/:id/groups/:groupId',
    async ({ identity, params }) => {
      const result = await identity.useCases.removeUserFromGroup.execute({
        userId: params.id,
        groupId: Number(params.groupId),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['update_users'],
      params: userGroupParamsSchema,
      detail: {
        tags: ['Users'],
        summary: 'Remove user from group',
        description: 'Removes a user from a specific permission group',
      },
    }
  )
