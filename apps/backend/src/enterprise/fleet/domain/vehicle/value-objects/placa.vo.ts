import { z } from 'zod'

/**
 * Placa brasileira (formato antigo e Mercosul)
 * Antigo: AAA-9999
 * Mercosul: AAA-9A99
 */
export const PlacaSchema = z
  .string()
  .regex(
    /^[A-Z]{3}-\d{4}$|^[A-Z]{3}-\d[A-Z]\d{2}$/,
    'Placa inválida. Use formato AAA-9999 ou AAA-9A99 (Mercosul)'
  )
  .brand<'Placa'>()

export type Placa = z.infer<typeof PlacaSchema>
