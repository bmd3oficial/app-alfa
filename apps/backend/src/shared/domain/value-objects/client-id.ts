import { z } from 'zod'

export const ClientIdSchema = z.string().uuid().brand<'ClientId'>()

export type ClientId = z.infer<typeof ClientIdSchema>

export function createClientId(value?: string): ClientId {
  return ClientIdSchema.parse(value ?? crypto.randomUUID())
}
