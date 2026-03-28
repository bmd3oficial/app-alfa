import type {
  Client,
  ClientAttachment,
  ClientContract,
  ClientStats,
} from '@/enterprise/clients/domain/client.entity'

let clientCounter = 0
let attachmentCounter = 0
let contractCounter = 0

export function resetClientFactory(): void {
  clientCounter = 0
  attachmentCounter = 0
  contractCounter = 0
}

/**
 * Helper to get override value or default, preserving explicit null values.
 */
function getOrDefault<T, K extends keyof T>(
  overrides: Partial<T>,
  key: K,
  defaultValue: T[K]
): T[K] {
  return key in overrides ? (overrides[key] as T[K]) : defaultValue
}

export function createClient(overrides: Partial<Client> = {}): Client {
  clientCounter++
  const now = new Date()
  return {
    id: getOrDefault(overrides, 'id', clientCounter),
    companyName: getOrDefault(overrides, 'companyName', `Test Company ${clientCounter}`),
    taxId: getOrDefault(overrides, 'taxId', '11222333000181'),
    stateRegistration: getOrDefault(overrides, 'stateRegistration', '123456789'),
    address: getOrDefault(overrides, 'address', 'Rua A'),
    addressNumber: getOrDefault(overrides, 'addressNumber', '100'),
    neighborhood: getOrDefault(overrides, 'neighborhood', 'Centro'),
    city: getOrDefault(overrides, 'city', 'Sao Paulo'),
    state: getOrDefault(overrides, 'state', 'SP'),
    postalCode: getOrDefault(overrides, 'postalCode', '01001-000'),
    email: getOrDefault(overrides, 'email', `client${clientCounter}@test.com`),
    phoneNumber: getOrDefault(overrides, 'phoneNumber', '(11) 99999-0000'),
    notes: getOrDefault(overrides, 'notes', null),
    status: getOrDefault(overrides, 'status', 'Ativo'),
    createdAt: getOrDefault(overrides, 'createdAt', now),
    updatedAt: getOrDefault(overrides, 'updatedAt', now),
  }
}

export function createClients(count: number, overrides: Partial<Client> = {}): Client[] {
  return Array.from({ length: count }, () => createClient(overrides))
}

export function createClientAttachment(
  overrides: Partial<ClientAttachment> = {}
): ClientAttachment {
  attachmentCounter++
  const now = new Date()
  return {
    id: getOrDefault(overrides, 'id', attachmentCounter),
    clientId: getOrDefault(overrides, 'clientId', 1),
    filename: getOrDefault(overrides, 'filename', `attachment-${attachmentCounter}.pdf`),
    originalFilename: getOrDefault(
      overrides,
      'originalFilename',
      `document-${attachmentCounter}.pdf`
    ),
    filePath: getOrDefault(
      overrides,
      'filePath',
      `/uploads/clients/attachment-${attachmentCounter}.pdf`
    ),
    fileSize: getOrDefault(overrides, 'fileSize', 1024),
    contentType: getOrDefault(overrides, 'contentType', 'application/pdf'),
    uploadedAt: getOrDefault(overrides, 'uploadedAt', now),
  }
}

export function createClientStats(overrides: Partial<ClientStats> = {}): ClientStats {
  return {
    clientId: overrides.clientId ?? 1,
    totalContracts: overrides.totalContracts ?? 5,
    activeContracts: overrides.activeContracts ?? 3,
    totalQuantity: overrides.totalQuantity ?? 10000,
    consumedQuantity: overrides.consumedQuantity ?? 2500,
    remainingQuantity: overrides.remainingQuantity ?? 7500,
  }
}

export function createClientContract(overrides: Partial<ClientContract> = {}): ClientContract {
  contractCounter++
  const now = new Date()
  const startDate = new Date(now)
  startDate.setDate(now.getDate() - 30)
  const endDate = new Date(now)
  endDate.setMonth(now.getMonth() + 6)
  return {
    id: overrides.id ?? contractCounter,
    contractNumber:
      overrides.contractNumber ?? `CTR-${contractCounter.toString().padStart(4, '0')}`,
    title: overrides.title ?? `Contract ${contractCounter}`,
    description: overrides.description ?? null,
    contractType: overrides.contractType ?? 'Transporte',
    status: overrides.status ?? 'Ativo',
    startDate: overrides.startDate ?? startDate,
    endDate: overrides.endDate ?? endDate,
    totalQuantity: overrides.totalQuantity ?? '1000.00',
    consumedQuantity: overrides.consumedQuantity ?? '0.00',
    unitType: overrides.unitType ?? 'TONELADA',
    createdAt: overrides.createdAt ?? now,
  }
}
