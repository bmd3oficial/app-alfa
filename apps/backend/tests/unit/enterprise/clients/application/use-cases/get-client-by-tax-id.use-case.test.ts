import { describe, expect, it } from 'bun:test'
import {
  GetClientByCnpjUseCase,
  GetClientByTaxIdUseCase,
} from '@/enterprise/clients/application/use-cases/get-client-by-tax-id.use-case'
import type { Client } from '@/enterprise/clients/domain/client.entity'
import type { ClientRepository } from '@/enterprise/clients/domain/client.repository'
import { ClientNotFoundError } from '@/enterprise/clients/domain/errors/client.errors'

const makeClient = (): Client => ({
  id: 1,
  companyName: 'Transportes Alfa',
  taxId: '12345678000199',
  stateRegistration: '123456789',
  address: 'Rua A',
  addressNumber: '100',
  neighborhood: 'Centro',
  city: 'Sao Paulo',
  state: 'SP',
  postalCode: '01001-000',
  email: 'contato@alfa.com',
  phoneNumber: '(11) 99999-0000',
  notes: 'Cliente prioritario',
  status: 'Ativo',
  createdAt: new Date('2026-01-10T10:00:00.000Z'),
  updatedAt: new Date('2026-01-11T10:00:00.000Z'),
})

describe('GetClientByTaxIdUseCase', () => {
  it('normalizes tax id before querying repository', async () => {
    let receivedTaxId: string | null = null
    const expectedClient = makeClient()
    const repository = {
      findByTaxId: async (taxId: string) => {
        receivedTaxId = taxId
        return expectedClient
      },
    } as unknown as ClientRepository

    const useCase = new GetClientByTaxIdUseCase(repository)
    const result = await useCase.execute({ taxId: '12.345.678/0001-99' })

    expect(receivedTaxId).toBe('12345678000199')
    expect(result).toEqual(expectedClient)
  })

  it('throws when client is not found', async () => {
    const repository = {
      findByTaxId: async () => null,
    } as unknown as ClientRepository

    const useCase = new GetClientByTaxIdUseCase(repository)

    await expect(useCase.execute({ taxId: '12345678000199' })).rejects.toBeInstanceOf(
      ClientNotFoundError
    )
  })
})

describe('GetClientByCnpjUseCase', () => {
  it('delegates to tax id use case with normalized value', async () => {
    let receivedTaxId: string | null = null
    const expectedClient = makeClient()
    const repository = {
      findByTaxId: async (taxId: string) => {
        receivedTaxId = taxId
        return expectedClient
      },
    } as unknown as ClientRepository

    const byTaxIdUseCase = new GetClientByTaxIdUseCase(repository)
    const byCnpjUseCase = new GetClientByCnpjUseCase(byTaxIdUseCase)

    const result = await byCnpjUseCase.execute({ cnpj: '12.345.678/0001-99' })

    expect(receivedTaxId).toBe('12345678000199')
    expect(result).toEqual(expectedClient)
  })
})
