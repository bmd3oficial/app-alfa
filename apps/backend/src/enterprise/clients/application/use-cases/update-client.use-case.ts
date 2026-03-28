import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type { Client, ClientStatus } from '../../domain/client.entity'
import type { ClientRepository } from '../../domain/client.repository'
import {
  ClientNotFoundError,
  InvalidTaxIdError,
  TaxIdAlreadyExistsError,
} from '../../domain/errors/client.errors'
import { createClientUpdatedEvent } from '../../domain/events/client-updated.event'
import { isValidTaxId, normalizeTaxId } from '../../domain/value-objects/tax-id.vo'

export interface UpdateClientInput {
  clientId: number
  data: {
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
}

export class UpdateClientUseCase {
  constructor(
    private readonly clientRepository: ClientRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: UpdateClientInput): Promise<Client> {
    return this.uow.transaction(async (ctx) => {
      const existingClient = await this.clientRepository.txFindById(ctx, input.clientId)
      if (!existingClient) {
        throw new ClientNotFoundError(input.clientId)
      }

      const inputTaxId = input.data.taxId ?? input.data.cnpj
      let normalizedTaxId: string | null | undefined
      if (input.data.taxId !== undefined || input.data.cnpj !== undefined) {
        if (inputTaxId) {
          normalizedTaxId = normalizeTaxId(inputTaxId)

          if (!isValidTaxId(normalizedTaxId)) {
            throw new InvalidTaxIdError(inputTaxId)
          }

          if (normalizedTaxId !== existingClient.taxId) {
            const clientWithTaxId = await this.clientRepository.txFindByTaxId(ctx, normalizedTaxId)
            if (clientWithTaxId) {
              throw new TaxIdAlreadyExistsError(inputTaxId)
            }
          }
        } else {
          normalizedTaxId = null
        }
      }

      const updatedClient = await this.clientRepository.txUpdate(ctx, input.clientId, {
        companyName: input.data.companyName ?? input.data.razaoSocial,
        taxId: normalizedTaxId,
        stateRegistration: input.data.stateRegistration ?? input.data.inscricaoEstadual,
        address: input.data.address ?? input.data.endereco,
        addressNumber: input.data.addressNumber ?? input.data.numero,
        neighborhood: input.data.neighborhood ?? input.data.bairro,
        city: input.data.city ?? input.data.cidade,
        state: input.data.state ?? input.data.estado,
        postalCode: input.data.postalCode ?? input.data.cep,
        email: input.data.email,
        phoneNumber: input.data.phoneNumber ?? input.data.telefone,
        notes: input.data.notes ?? input.data.observacoes,
        status: input.data.status,
      })

      if (!updatedClient) {
        throw new ClientNotFoundError(input.clientId)
      }

      await this.eventBus.publish(
        createClientUpdatedEvent({
          clientId: input.clientId,
          changes: input.data as Record<string, unknown>,
        })
      )

      return updatedClient
    })
  }
}
