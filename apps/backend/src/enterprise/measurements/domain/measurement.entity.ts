/**
 * Measurement status enum matching database values.
 */
export type MeasurementStatus = 'Em Aberto' | 'Aprovado' | 'Rejeitado' | 'Finalizado'

/**
 * Core Measurement entity representing a single measurement record.
 * Maps directly to the measurements table in the database.
 */
export interface Measurement {
  id: number
  // Relationships
  contractId: number | null
  userId: string
  driverId: number | null
  // Denormalized data (historical record)
  client: string
  driver: string
  plate: string
  // Date/time fields
  contractDate: string
  time: string | null
  ticket: string | null
  // Measurement values (TONELADA type)
  netWeight: string | null
  finalDisposition: string | null
  tipoMedicao: string | null
  // Km values (FIXO type)
  kmInicial: string | null
  kmFinal: string | null
  custoViagem: string | null
  // Calculated amounts
  amountToPay: string
  aliquot: string
  iss: string
  ir: string
  // Frozen contract values (snapshot at measurement time)
  pricePerTon: string | null
  issRate: string | null
  irRate: string | null
  // Metadata
  observations: string | null
  status: MeasurementStatus
  createdAt: Date
  updatedAt: Date
}

/**
 * Simplified contract data included in measurement relations.
 */
export interface MeasurementContract {
  id: number
  contractNumber: string | null
  title: string
  unitType: string | null
}

/**
 * Measurement attachment entity.
 */
export interface MeasurementAttachment {
  id: number
  measurementId: number
  filename: string
  originalFilename: string
  filePath: string
  fileSize: number | null
  contentType: string | null
  uploadedAt: Date
}

/**
 * Measurement with related entities eagerly loaded.
 * Used for detailed views that need contract info and attachments.
 */
export interface MeasurementWithRelations extends Measurement {
  contract: MeasurementContract | null
  attachments: MeasurementAttachment[]
}
