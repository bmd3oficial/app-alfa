import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import {
  DocumentAlreadyExistsError,
  InvalidDocumentError,
  SupplierNotFoundError,
} from '../../domain/errors/supplier.errors'
import { createSupplierUpdatedEvent } from '../../domain/events/supplier-updated.event'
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

export interface UpdateSupplierInput {
  supplierId: number
  data: {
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
}

export class UpdateSupplierUseCase {
  constructor(
    private readonly supplierRepository: SupplierRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: UpdateSupplierInput): Promise<Supplier> {
    return this.uow.transaction(async (ctx) => {
      const existingSupplier = await this.supplierRepository.txFindById(ctx, input.supplierId)
      if (!existingSupplier) {
        throw new SupplierNotFoundError(input.supplierId)
      }

      const inputDocument = pickDefined(input.data.document, input.data.documento)
      let normalizedDocument: string | null | undefined

      if (input.data.document !== undefined || input.data.documento !== undefined) {
        if (inputDocument) {
          normalizedDocument = normalizeDocument(inputDocument)

          if (!isValidDocument(normalizedDocument)) {
            throw new InvalidDocumentError(inputDocument)
          }

          if (normalizedDocument !== existingSupplier.document) {
            const supplierWithDocument = await this.supplierRepository.txFindByDocument(
              ctx,
              normalizedDocument
            )
            if (supplierWithDocument && supplierWithDocument.id !== input.supplierId) {
              throw new DocumentAlreadyExistsError(inputDocument)
            }
          }
        } else {
          normalizedDocument = null
        }
      }

      const updateData = {
        personType: pickDefined(input.data.personType, input.data.tipoPessoa),
        companyName: pickDefined(input.data.companyName, input.data.razaoSocial),
        tradeName: pickDefined(input.data.tradeName, input.data.nomeFantasia),
        ...(normalizedDocument !== undefined && { document: normalizedDocument }),
        stateRegistration: pickDefined(input.data.stateRegistration, input.data.inscricaoEstadual),
        municipalRegistration: pickDefined(
          input.data.municipalRegistration,
          input.data.inscricaoMunicipal
        ),
        address: pickDefined(input.data.address, input.data.endereco),
        addressNumber: pickDefined(input.data.addressNumber, input.data.numero),
        addressComplement: pickDefined(input.data.addressComplement, input.data.complemento),
        neighborhood: pickDefined(input.data.neighborhood, input.data.bairro),
        city: pickDefined(input.data.city, input.data.cidade),
        state: pickDefined(input.data.state, input.data.estado),
        postalCode: pickDefined(input.data.postalCode, input.data.cep),
        email: input.data.email,
        phoneNumber: pickDefined(input.data.phoneNumber, input.data.telefone),
        mobileNumber: pickDefined(input.data.mobileNumber, input.data.celular),
        responsibleContact: pickDefined(
          input.data.responsibleContact,
          input.data.contatoResponsavel
        ),
        bankName: pickDefined(input.data.bankName, input.data.banco),
        bankBranch: pickDefined(input.data.bankBranch, input.data.agencia),
        bankAccount: pickDefined(input.data.bankAccount, input.data.conta),
        accountType: pickDefined(input.data.accountType, input.data.tipoConta),
        pixKey: pickDefined(input.data.pixKey, input.data.pix),
        category: pickDefined(input.data.category, input.data.categoria),
        notes: pickDefined(input.data.notes, input.data.observacoes),
        status: input.data.status,
      }

      const result = await this.supplierRepository.txUpdate(ctx, input.supplierId, updateData)
      if (!result) {
        throw new SupplierNotFoundError(input.supplierId)
      }

      await this.eventBus.publish(
        createSupplierUpdatedEvent({
          supplierId: result.id,
          changes: input.data as Record<string, unknown>,
        })
      )

      return result
    })
  }
}
