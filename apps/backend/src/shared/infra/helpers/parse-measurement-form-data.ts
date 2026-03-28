/**
 * Parses a FormData body from the frontend's measurement create/update requests.
 * The frontend sends snake_case field names (legacy FastAPI format) while the
 * backend expects camelCase. This helper normalises the field names and coerces
 * string values to the correct types.
 */

const SNAKE_TO_CAMEL: Record<string, string> = {
  contract_id: 'contractId',
  contract_date: 'contractDate',
  net_weight: 'netWeight',
  final_disposition: 'finalDisposition',
  amount_to_pay: 'amountToPay',
  driver_id: 'driverId',
  custo_viagem: 'custoViagem',
  tipo_medicao: 'tipoMedicao',
  km_inicial: 'kmInicial',
  km_final: 'kmFinal',
}

const NUMERIC_FIELDS = new Set(['contractId', 'driverId'])

export interface ParsedMeasurementFormData {
  fields: Record<string, unknown>
  files: File[]
}

export function parseMeasurementFormData(formData: FormData): ParsedMeasurementFormData {
  const fields: Record<string, unknown> = {}
  const files: File[] = []

  for (const [key, value] of formData.entries()) {
    if (typeof value !== 'string') {
      files.push(value as File)
      continue
    }

    const normalizedKey = SNAKE_TO_CAMEL[key] ?? key

    if (NUMERIC_FIELDS.has(normalizedKey)) {
      const trimmed = (value as string).trim()
      if (trimmed === '' || trimmed === 'null' || trimmed === 'undefined') {
        fields[normalizedKey] = null
      } else {
        const num = Number(trimmed)
        fields[normalizedKey] = Number.isNaN(num) ? null : num
      }
    } else {
      const strValue = value as string
      // Treat empty strings / literal "null" as null for optional fields
      fields[normalizedKey] =
        strValue === '' || strValue === 'null' || strValue === 'undefined' ? null : strValue
    }
  }

  return { fields, files }
}
