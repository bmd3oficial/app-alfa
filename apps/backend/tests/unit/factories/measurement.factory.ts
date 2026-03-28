import type {
  Measurement,
  MeasurementAttachment,
  MeasurementContract,
  MeasurementWithRelations,
} from '@/enterprise/measurements/domain/measurement.entity'

let measurementCounter = 0

/**
 * Creates a mock Measurement object for testing.
 * Each call generates a unique measurement with incrementing IDs.
 */
export function createMeasurement(overrides: Partial<Measurement> = {}): Measurement {
  measurementCounter++
  const now = new Date()

  return {
    id: 'id' in overrides ? overrides.id! : measurementCounter,
    contractId: 'contractId' in overrides ? overrides.contractId : 1,
    userId: overrides.userId ?? `user-${measurementCounter}`,
    driverId: overrides.driverId ?? null,
    client: overrides.client ?? `Test Client ${measurementCounter}`,
    driver: overrides.driver ?? `Test Driver ${measurementCounter}`,
    plate: overrides.plate ?? `ABC-${String(measurementCounter).padStart(4, '0')}`,
    contractDate: overrides.contractDate ?? '2024-01-15',
    time: overrides.time ?? '14:30',
    ticket: overrides.ticket ?? `TKT-${measurementCounter}`,
    netWeight: overrides.netWeight ?? '10.50',
    finalDisposition: overrides.finalDisposition ?? '10.00',
    tipoMedicao: overrides.tipoMedicao ?? 'Rolante',
    kmInicial: overrides.kmInicial ?? null,
    kmFinal: overrides.kmFinal ?? null,
    custoViagem: overrides.custoViagem ?? null,
    amountToPay: overrides.amountToPay ?? '210.00',
    aliquot: overrides.aliquot ?? '5.00',
    iss: overrides.iss ?? '10.50',
    ir: overrides.ir ?? '3.15',
    pricePerTon: overrides.pricePerTon ?? '20.00',
    issRate: overrides.issRate ?? '5.00',
    irRate: overrides.irRate ?? '1.50',
    observations: overrides.observations ?? null,
    status: overrides.status ?? 'Em Aberto',
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  }
}

/**
 * Creates a mock MeasurementContract object for testing.
 */
export function createMeasurementContract(
  overrides: Partial<MeasurementContract> = {}
): MeasurementContract {
  return {
    id: 'id' in overrides ? overrides.id! : 1,
    contractNumber: overrides.contractNumber ?? 'CTR-001',
    title: overrides.title ?? 'Test Contract',
    unitType: overrides.unitType ?? 'TONELADA',
  }
}

/**
 * Creates a mock MeasurementAttachment object for testing.
 */
export function createMeasurementAttachment(
  measurementId: number,
  overrides: Partial<MeasurementAttachment> = {}
): MeasurementAttachment {
  const attachmentId = 'id' in overrides ? overrides.id! : measurementCounter + 100

  return {
    id: attachmentId,
    measurementId,
    filename: overrides.filename ?? `file-${attachmentId}.pdf`,
    originalFilename: overrides.originalFilename ?? `original-${attachmentId}.pdf`,
    filePath: overrides.filePath ?? `/uploads/measurements/${measurementId}/${attachmentId}.pdf`,
    fileSize: overrides.fileSize ?? 1024,
    contentType: overrides.contentType ?? 'application/pdf',
    uploadedAt: overrides.uploadedAt ?? new Date(),
  }
}

/**
 * Creates a mock MeasurementWithRelations object for testing.
 */
export function createMeasurementWithRelations(
  overrides: Partial<MeasurementWithRelations> = {}
): MeasurementWithRelations {
  const baseMeasurement = createMeasurement(overrides)

  return {
    ...baseMeasurement,
    contract: overrides.contract !== undefined ? overrides.contract : createMeasurementContract(),
    attachments: overrides.attachments ?? [],
  }
}

/**
 * Creates multiple mock Measurements for testing list operations.
 */
export function createMeasurements(
  count: number,
  overrides: Partial<Measurement> = {}
): Measurement[] {
  return Array.from({ length: count }, () => createMeasurement(overrides))
}

/**
 * Resets the measurement counter. Useful for test isolation.
 */
export function resetMeasurementFactory(): void {
  measurementCounter = 0
}

/**
 * Creates a measurement with FIXO contract type (km-based).
 */
export function createFixoMeasurement(overrides: Partial<Measurement> = {}): Measurement {
  return createMeasurement({
    netWeight: null,
    finalDisposition: null,
    pricePerTon: null,
    kmInicial: '1000.00',
    kmFinal: '1150.00',
    custoViagem: '300.00',
    tipoMedicao: null,
    ...overrides,
  })
}
