import { z } from 'zod'

export const IpvaStatusSchema = z.enum(['Em dia', 'Vencido', 'Não possui'])
export type IpvaStatus = z.infer<typeof IpvaStatusSchema>

export function getIpvaStatus(expiryDate: Date | null): IpvaStatus {
  if (!expiryDate) return 'Não possui'
  return expiryDate > new Date() ? 'Em dia' : 'Vencido'
}
