export type ClientStatus = 'Ativo' | 'Inativo'

export interface Client {
  id: number
  companyName: string | null
  taxId: string | null
  stateRegistration: string | null
  address: string | null
  addressNumber: string | null
  neighborhood: string | null
  city: string | null
  state: string | null
  postalCode: string | null
  email: string | null
  phoneNumber: string | null
  notes: string | null
  status: ClientStatus
  createdAt: Date
  updatedAt: Date
}

export interface ClientContact {
  id: number
  clientId: number
  contactType: 'phone' | 'email' | 'whatsapp'
  value: string
}

export interface ClientAttachment {
  id: number
  clientId: number
  filename: string
  originalFilename: string
  filePath: string
  fileSize: number | null
  contentType: string | null
  uploadedAt: Date
}

export interface ClientWithContacts extends Client {
  contacts: ClientContact[]
}

export interface ClientStats {
  clientId: number
  totalContracts: number
  activeContracts: number
  totalQuantity: number
  consumedQuantity: number
  remainingQuantity: number
}

/**
 * Simplified contract representation for client contracts listing.
 * Full contract entity will be in the Contracts bounded context.
 */
export type ContractStatus = 'Ativo' | 'Inativo' | 'Suspenso' | 'Encerrado' | 'Vencido'

export interface ClientContract {
  id: number
  contractNumber: string | null
  title: string
  description: string | null
  contractType: string | null
  status: ContractStatus
  startDate: Date
  endDate: Date
  totalQuantity: string | null
  consumedQuantity: string | null
  unitType: string | null
  createdAt: Date
}
