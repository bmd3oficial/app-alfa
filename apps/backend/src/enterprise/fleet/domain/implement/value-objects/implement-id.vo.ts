import { z } from 'zod'

export const ImplementIdSchema = z.number().int().positive().brand<'ImplementId'>()
export type ImplementId = z.infer<typeof ImplementIdSchema>
