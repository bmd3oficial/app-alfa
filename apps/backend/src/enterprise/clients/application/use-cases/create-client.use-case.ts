import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type { Client, ClientStatus } from '../../domain/client.entity'
import type { ClientRepository } from '../../domain/client.repository'
import { InvalidTaxIdError, TaxIdAlreadyExistsError } from '../../domain/errors/client.errors'
import { createClientCreatedEvent } from '../../domain/events/client-created.event'
import { isValidTaxId, normalizeTaxId } from '../../domain/value-objects/tax-id.vo'

export interface CreateClientInput {
  companyName?: string | null
  taxId?: string | null
  stateRegistration?: string | null
  address?: string | null
  addressNumber?: string | null
  neighborhood?: string | null
  city?: string | null
  state?: string | null
  postalCode?: string | null
  email?: string | null
  phoneNumber?: string | null
  notes?: string | null
  status?: ClientStatus
  /** @deprecated Temporary alias for compatibility during migration. */
  razaoSocial?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  cnpj?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  inscricaoEstadual?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  endereco?: string | null
  /** @deprecated Temporary alias for compatibility during migration. */
  numero?: string | null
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
  observacoes?: string | null
}

export class CreateClientUseCase {
  constructor(
    private readonly clientRepository: ClientRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: CreateClientInput): Promise<Client> {
    return this.uow.transaction(async (ctx) => {
      const incomingTaxId = input.taxId ?? input.cnpj
      let normalizedTaxId: string | null = null
      if (incomingTaxId) {
        normalizedTaxId = normalizeTaxId(incomingTaxId)

        if (!isValidTaxId(normalizedTaxId)) {
          throw new InvalidTaxIdError(incomingTaxId)
        }

        const existingClient = await this.clientRepository.txFindByTaxId(ctx, normalizedTaxId)
        if (existingClient) {
          throw new TaxIdAlreadyExistsError(incomingTaxId)
        }
      }

      const client = await this.clientRepository.txCreate(ctx, {
        companyName: input.companyName ?? input.razaoSocial,
        taxId: normalizedTaxId,
        stateRegistration: input.stateRegistration ?? input.inscricaoEstadual,
        address: input.address ?? input.endereco,
        addressNumber: input.addressNumber ?? input.numero,
        neighborhood: input.neighborhood ?? input.bairro,
        city: input.city ?? input.cidade,
        state: input.state ?? input.estado,
        postalCode: input.postalCode ?? input.cep,
        email: input.email,
        phoneNumber: input.phoneNumber ?? input.telefone,
        notes: input.notes ?? input.observacoes,
        status: input.status,
      })

      await this.eventBus.publish(
        createClientCreatedEvent({
          clientId: client.id,
          companyName: client.companyName ?? null,
          taxId: client.taxId ?? null,
        })
      )

      return client
    })
  }
}
