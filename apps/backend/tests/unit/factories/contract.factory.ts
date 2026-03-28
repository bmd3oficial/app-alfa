import type {
  Contract,
  ContractSimple,
  ContractStatus,
  ContractSummary,
  ContractWithClient,
  ExpiringContract,
} from '@/enterprise/contracts/domain/contract.entity'
import type { ContractAttachment } from '@/enterprise/contracts/domain/contract-attachment.entity'

let contractCounter = 0
let attachmentCounter = 0

/**
 * Helper to get override value or default, preserving explicit null values.
 * Uses 'in' operator to check if key exists (even if value is null).
 */
function getOrDefault<T, K extends keyof T>(
  overrides: Partial<T>,
  key: K,
  defaultValue: T[K]
): T[K] {
  return key in overrides ? (overrides[key] as T[K]) : defaultValue
}

/**
 * Creates a mock Contract object for testing.
 * Each call generates a unique contract with incrementing IDs.
 * Explicit null values in overrides are preserved (not replaced by defaults).
 */
export function createContract(overrides: Partial<Contract> = {}): Contract {
  contractCounter++
  const now = new Date()
  const startDate = new Date(now)
  startDate.setDate(now.getDate() - 30) // Started 30 days ago
  const endDate = new Date(now)
  endDate.setMonth(now.getMonth() + 6) // Ends in 6 months

  return {
    id: getOrDefault(overrides, 'id', contractCounter),
    contractNumber: getOrDefault(
      overrides,
      'contractNumber',
      `CTR-${contractCounter.toString().padStart(4, '0')}`
    ),
    title: getOrDefault(overrides, 'title', `Test Contract ${contractCounter}`),
    description: getOrDefault(
      overrides,
      'description',
      `Description for contract ${contractCounter}`
    ),
    contractType: getOrDefault(overrides, 'contractType', 'Transporte'),
    clientId: getOrDefault(overrides, 'clientId', 1),
    contractValue: getOrDefault(overrides, 'contractValue', '10000.00'),
    monthlyValue: getOrDefault(overrides, 'monthlyValue', '1000.00'),
    unitType: getOrDefault(overrides, 'unitType', 'TONELADA'),
    totalQuantity: getOrDefault(overrides, 'totalQuantity', '1000.00'),
    consumedQuantity: getOrDefault(overrides, 'consumedQuantity', '0.00'),
    unitPrice: getOrDefault(overrides, 'unitPrice', '10.00'),
    pricePerTon: getOrDefault(overrides, 'pricePerTon', '10.00'),
    issRate: getOrDefault(overrides, 'issRate', '5.00'),
    irRate: getOrDefault(overrides, 'irRate', '1.50'),
    localColeta: getOrDefault(overrides, 'localColeta', 'Local de coleta padrão'),
    valorDisposicao: getOrDefault(overrides, 'valorDisposicao', '50.00'),
    valorCobrado: getOrDefault(overrides, 'valorCobrado', '100.00'),
    valorViagem: getOrDefault(overrides, 'valorViagem', '200.00'),
    valorKmRodado: getOrDefault(overrides, 'valorKmRodado', '2.50'),
    aliquota: getOrDefault(overrides, 'aliquota', '0.10'),
    startDate: getOrDefault(overrides, 'startDate', startDate),
    endDate: getOrDefault(overrides, 'endDate', endDate),
    signingDate: getOrDefault(overrides, 'signingDate', startDate),
    status: getOrDefault(overrides, 'status', 'Ativo'),
    progressPercentage: getOrDefault(overrides, 'progressPercentage', 0),
    paymentTerms: getOrDefault(overrides, 'paymentTerms', '30 dias'),
    deliveryTerms: getOrDefault(overrides, 'deliveryTerms', 'FOB'),
    billingFrequency: getOrDefault(overrides, 'billingFrequency', 'Mensal'),
    observations: getOrDefault(overrides, 'observations', null),
    contractConditions: getOrDefault(overrides, 'contractConditions', null),
    renewalTerms: getOrDefault(overrides, 'renewalTerms', null),
    notificationCount: getOrDefault(overrides, 'notificationCount', 0),
    alertDaysBeforeExpiry: getOrDefault(overrides, 'alertDaysBeforeExpiry', 30),
    autoRenewal: getOrDefault(overrides, 'autoRenewal', false),
    renewalPeriodMonths: getOrDefault(overrides, 'renewalPeriodMonths', 12),
    userId: getOrDefault(overrides, 'userId', 'user-123'),
    version: getOrDefault(overrides, 'version', 1),
    createdAt: getOrDefault(overrides, 'createdAt', now),
    updatedAt: getOrDefault(overrides, 'updatedAt', now),
  }
}

/**
 * Creates a mock ContractWithClient object for testing.
 */
export function createContractWithClient(
  overrides: Partial<ContractWithClient> = {},
  clientOverrides: Partial<NonNullable<ContractWithClient['client']>> = {}
): ContractWithClient {
  const contract = createContract(overrides)
  return {
    ...contract,
    client: {
      id: clientOverrides.id ?? contract.clientId,
      razaoSocial: clientOverrides.razaoSocial ?? `Client ${contract.clientId}`,
      cnpj: clientOverrides.cnpj ?? '12.345.678/0001-90',
    },
  }
}

/**
 * Creates a mock ContractSimple object for testing.
 */
export function createContractSimple(overrides: Partial<ContractSimple> = {}): ContractSimple {
  contractCounter++
  return {
    id: overrides.id ?? contractCounter,
    contractNumber:
      overrides.contractNumber ?? `CTR-${contractCounter.toString().padStart(4, '0')}`,
    title: overrides.title ?? `Test Contract ${contractCounter}`,
    clientId: overrides.clientId ?? 1,
    status: overrides.status ?? 'Ativo',
  }
}

/**
 * Creates a mock ContractSummary object for testing.
 */
export function createContractSummary(overrides: Partial<ContractSummary> = {}): ContractSummary {
  return {
    total: overrides.total ?? 10,
    active: overrides.active ?? 5,
    inactive: overrides.inactive ?? 1,
    suspended: overrides.suspended ?? 1,
    closed: overrides.closed ?? 2,
    expired: overrides.expired ?? 1,
    totalValue: overrides.totalValue ?? 100000,
    totalQuantity: overrides.totalQuantity ?? 10000,
    consumedQuantity: overrides.consumedQuantity ?? 2500,
  }
}

/**
 * Creates a mock ExpiringContract object for testing.
 */
export function createExpiringContract(
  overrides: Partial<ExpiringContract> = {},
  clientOverrides: Partial<NonNullable<ExpiringContract['client']>> = {}
): ExpiringContract {
  contractCounter++
  const now = new Date()
  const startDate = new Date(now)
  startDate.setMonth(now.getMonth() - 11) // Started 11 months ago
  const endDate = new Date(now)
  endDate.setDate(now.getDate() + (overrides.daysRemaining ?? 15)) // Expiring soon

  return {
    ...createContract({
      ...overrides,
      startDate,
      endDate,
    }),
    daysRemaining: overrides.daysRemaining ?? 15,
    client: {
      id: clientOverrides.id ?? overrides.clientId ?? 1,
      razaoSocial: clientOverrides.razaoSocial ?? `Client ${overrides.clientId ?? 1}`,
      cnpj: clientOverrides.cnpj ?? '12.345.678/0001-90',
    },
  }
}

/**
 * Creates multiple mock Contracts for testing list operations.
 */
export function createContracts(count: number, overrides: Partial<Contract> = {}): Contract[] {
  return Array.from({ length: count }, () => createContract(overrides))
}

/**
 * Creates multiple mock ContractsWithClient for testing list operations.
 */
export function createContractsWithClient(
  count: number,
  overrides: Partial<ContractWithClient> = {}
): ContractWithClient[] {
  return Array.from({ length: count }, () => createContractWithClient(overrides))
}

/**
 * Creates a mock ContractAttachment object for testing.
 */
export function createContractAttachment(
  overrides: Partial<ContractAttachment> = {}
): ContractAttachment {
  attachmentCounter++
  const now = new Date()

  return {
    id: overrides.id ?? attachmentCounter,
    contractId: overrides.contractId ?? 1,
    filename: overrides.filename ?? `attachment-${attachmentCounter}.pdf`,
    originalFilename: overrides.originalFilename ?? `document-${attachmentCounter}.pdf`,
    filePath: overrides.filePath ?? `/uploads/contracts/attachment-${attachmentCounter}.pdf`,
    fileSize: overrides.fileSize ?? 1024,
    contentType: overrides.contentType ?? 'application/pdf',
    uploadedAt: overrides.uploadedAt ?? now,
  }
}

/**
 * Creates a contract with specific status for testing status-based queries.
 */
export function createContractWithStatus(status: ContractStatus): Contract {
  return createContract({ status })
}

/**
 * Resets the contract counter. Useful for test isolation.
 */
export function resetContractFactory(): void {
  contractCounter = 0
  attachmentCounter = 0
}
