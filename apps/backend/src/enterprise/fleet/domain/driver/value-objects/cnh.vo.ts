import { z } from 'zod'

/**
 * CNH (Carteira Nacional de Habilitação) Value Object
 *
 * Brazilian driver's license number validation.
 * Must be exactly 11 numeric digits.
 *
 * @example
 * const cnh: CNH = CNHSchema.parse('12345678901')
 * const cnhFormatted: CNH = CNHSchema.parse('123.456.789-01') // também aceita
 */
export const CNHSchema = z
  .string()
  .transform((val) => val.replace(/\D/g, '')) // Remove formatação
  .refine((val) => /^\d{11}$/.test(val), {
    message: 'CNH deve conter exatamente 11 dígitos numéricos',
  })
  .brand<'CNH'>()

export type CNH = z.infer<typeof CNHSchema>
