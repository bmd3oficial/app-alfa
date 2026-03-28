import { Elysia } from 'elysia'
import { db } from '@/shared/infra/database/connection'

export const databasePlugin = new Elysia({ name: 'database-plugin' }).decorate('db', db)
