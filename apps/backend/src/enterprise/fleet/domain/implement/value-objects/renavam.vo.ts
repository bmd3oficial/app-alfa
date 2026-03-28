import { z } from 'zod'

export const RenavamSchema = z
  .string()
  .regex(/^\d{11}$/, 'Renavam deve ter 11 dígitos')
  .brand<'Renavam'>()
export type Renavam = z.infer<typeof RenavamSchema>
