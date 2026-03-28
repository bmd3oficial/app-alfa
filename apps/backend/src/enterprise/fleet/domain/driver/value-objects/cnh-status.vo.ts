/**
 * CNH Status Value Object
 *
 * Reuses DocumentStatus pattern from Vehicle for consistency.
 * Auto-calculated based on cnhValidUntil date.
 *
 * @example
 * const status = getCNHStatus(new Date('2027-01-01')) // 'Em dia'
 * const status2 = getCNHStatus(new Date('2020-01-01')) // 'Vencido'
 * const status3 = getCNHStatus(null) // 'Não possui'
 */
export {
  type DocumentStatus as CNHStatus,
  DocumentStatusSchema as CNHStatusSchema,
  getDocumentStatus as getCNHStatus,
} from '../../vehicle/value-objects/document-status.vo'
