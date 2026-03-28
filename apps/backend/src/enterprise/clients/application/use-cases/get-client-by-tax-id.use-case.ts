import type { Client } from '../../domain/client.entity'
import type { ClientRepository } from '../../domain/client.repository'
import { ClientNotFoundError } from '../../domain/errors/client.errors'
import { normalizeTaxId } from '../../domain/value-objects/tax-id.vo'

export interface GetClientByTaxIdInput {
  taxId: string
}

export class GetClientByTaxIdUseCase {
  constructor(private readonly clientRepository: ClientRepository) {}

  async execute(input: GetClientByTaxIdInput): Promise<Client> {
    const normalizedTaxId = normalizeTaxId(input.taxId)
    const client = await this.clientRepository.findByTaxId(normalizedTaxId)

    if (!client) {
      throw new ClientNotFoundError(`taxId ${input.taxId}`)
    }

    return client
  }
}

export interface GetClientByCnpjInput {
  cnpj: string
}

export class GetClientByCnpjUseCase {
  constructor(private readonly delegate: GetClientByTaxIdUseCase) {}

  async execute(input: GetClientByCnpjInput): Promise<Client> {
    return this.delegate.execute({ taxId: input.cnpj })
  }
}
