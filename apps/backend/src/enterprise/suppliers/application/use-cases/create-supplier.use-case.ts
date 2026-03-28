import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import {
  DocumentAlreadyExistsError,
  InvalidDocumentError,
} from '../../domain/errors/supplier.errors'
import { createSupplierCreatedEvent } from '../../domain/events/supplier-created.event'
import type {
  AccountType,
  PersonType,
  Supplier,
  SupplierStatus,
} from '../../domain/supplier.entity'
import type { SupplierRepository } from '../../domain/supplier.repository'
import { isValidDocument, normalizeDocument } from '../../domain/value-objects/document.vo'

function pickDefined<T>(primary: T | undefined, legacy: T | undefined): T | undefined {
  return primary !== undefined ? primary : legacy
}

export interface CreateSupplierInput {
  personType?: PersonType | null
  companyName?: string | null
  tradeName?: string | null
  document?: string | null
  stateRegistration?: string | null
  municipalRegistration?: string | null
  address?: string | null
  addressNumber?: string | null
  addressComplement?: string | null
  neighborhood?: string | null
  city?: string | null
  state?: string | null
  postalCode?: string | null
  email?: string | null
  phoneNumber?: string | null
  mobileNumber?: string | null
  responsibleContact?: string | null
  bankName?: string | null
  bankBranch?: string | null
  bankAccount?: string | null
  accountType?: AccountType | null
  pixKey?: string | null
  category?: string | null
  notes?: string | null
  status?: SupplierStatus
  /** @deprecated Temporary alias for compatibility during migration. */
  tipoPessoa?: PersonType | null
  /** @deprecated Temporary alias for compatibility during migration. */
  razaoSocial?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  nomeFantasia?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  documento?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  inscricaoEstadual?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  inscricaoMunicipal?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  endereco?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  numero?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  complemento?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  bairro?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  cidade?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  estado?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  cep?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  telefone?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  celular?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  contatoResponsavel?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  banco?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  agencia?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  conta?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  tipoConta?: AccountType | null
  /** @deprecated Temporary alias for compatibility during migration. */
  pix?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  categoria?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  observacoes?: string | null
}

export class CreateSupplierUseCase {
  constructor(
    private readonly supplierRepository: SupplierRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: CreateSupplierInput): Promise<Supplier> {
    return this.uow.transaction(async (ctx) => {
      const incomingDocument = pickDefined(input.document, input.documento)
      let normalizedDocument: string | null = null

      if (incomingDocument) {
        normalizedDocument = normalizeDocument(incomingDocument)

        if (!isValidDocument(normalizedDocument)) {
          throw new InvalidDocumentError(incomingDocument)
        }

        const existingSupplier = await this.supplierRepository.txFindByDocument(
          ctx,
          normalizedDocument
        )
        if (existingSupplier) {
          throw new DocumentAlreadyExistsError(incomingDocument)
        }
      }

      const created = await this.supplierRepository.txCreate(ctx, {
        personType: pickDefined(input.personType, input.tipoPessoa),
        companyName: pickDefined(input.companyName, input.razaoSocial),
        tradeName: pickDefined(input.tradeName, input.nomeFantasia),
        document: normalizedDocument,
        stateRegistration: pickDefined(input.stateRegistration, input.inscricaoEstadual),
        municipalRegistration: pickDefined(input.municipalRegistration, input.inscricaoMunicipal),
        address: pickDefined(input.address, input.endereco),
        addressNumber: pickDefined(input.addressNumber, input.numero),
        addressComplement: pickDefined(input.addressComplement, input.complemento),
        neighborhood: pickDefined(input.neighborhood, input.bairro),
        city: pickDefined(input.city, input.cidade),
        state: pickDefined(input.state, input.estado),
        postalCode: pickDefined(input.postalCode, input.cep),
        email: input.email,
        phoneNumber: pickDefined(input.phoneNumber, input.telefone),
        mobileNumber: pickDefined(input.mobileNumber, input.celular),
        responsibleContact: pickDefined(input.responsibleContact, input.contatoResponsavel),
        bankName: pickDefined(input.bankName, input.banco),
        bankBranch: pickDefined(input.bankBranch, input.agencia),
        bankAccount: pickDefined(input.bankAccount, input.conta),
        accountType: pickDefined(input.accountType, input.tipoConta),
        pixKey: pickDefined(input.pixKey, input.pix),
        category: pickDefined(input.category, input.categoria),
        notes: pickDefined(input.notes, input.observacoes),
        status: input.status,
      })

      await this.eventBus.publish(
        createSupplierCreatedEvent({
          supplierId: created.id,
          companyName: created.companyName ?? null,
          document: created.document ?? null,
        })
      )

      return created
    })
  }
}
