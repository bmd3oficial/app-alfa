import { z } from 'zod'

export const DocumentStatusSchema = z.enum(['Em dia', 'Vencido', 'Não possui'])
export type DocumentStatus = z.infer<typeof DocumentStatusSchema>

/**
 * Calcula o status de um documento baseado na data de validade
 */
export function getDocumentStatus(validUntil: Date | null): DocumentStatus {
  if (!validUntil) return 'Não possui'
  return validUntil > new Date() ? 'Em dia' : 'Vencido'
}
