import { z } from 'zod'

export const AnttStatusSchema = z.enum(['Em dia', 'Vencido', 'Não possui'])
export type AnttStatus = z.infer<typeof AnttStatusSchema>

export function getAnttStatus(expiryDate: Date | null): AnttStatus {
  if (!expiryDate) return 'Não possui'
  return expiryDate > new Date() ? 'Em dia' : 'Vencido'
}
