import { describe, expect, it } from 'bun:test'
import type { Client } from '@/enterprise/clients/domain/client.entity'
import {
  toCreateClientUseCaseInput,
  toInternalCreateClientInput,
  toInternalUpdateClientInput,
  toLegacyClientPayload,
  toUpdateClientUseCaseData,
} from '@/enterprise/clients/presentation/http/clients-compat.mapper'

describe('Clients HTTP compatibility mapper', () => {
  it('maps legacy create payload to normalized input and back to use-case input', () => {
    const legacyPayload = {
      razaoSocial: 'Transportes Alfa',
      cnpj: '12.345.678/0001-99',
      inscricaoEstadual: '123456789',
      endereco: 'Rua A',
      numero: '100',
      bairro: 'Centro',
      cidade: 'Sao Paulo',
      estado: 'SP',
      cep: '01001-000',
      email: 'contato@alfa.com',
      telefone: '(11) 99999-0000',
      observacoes: 'Cliente prioritario',
      status: 'Ativo' as const,
    }

    const normalized = toInternalCreateClientInput(legacyPayload)
    const useCaseInput = toCreateClientUseCaseInput(normalized)

    expect(useCaseInput).toEqual({
      companyName: legacyPayload.razaoSocial,
      taxId: legacyPayload.cnpj,
      stateRegistration: legacyPayload.inscricaoEstadual,
      address: legacyPayload.endereco,
      addressNumber: legacyPayload.numero,
      neighborhood: legacyPayload.bairro,
      city: legacyPayload.cidade,
      state: legacyPayload.estado,
      postalCode: legacyPayload.cep,
      email: legacyPayload.email,
      phoneNumber: legacyPayload.telefone,
      notes: legacyPayload.observacoes,
      status: legacyPayload.status,
    })
  })

  it('maps partial legacy update payload while preserving explicit nulls', () => {
    const legacyPayload = {
      telefone: null,
      email: 'novo-email@alfa.com',
    }

    const normalized = toInternalUpdateClientInput(legacyPayload)
    const useCaseInput = toUpdateClientUseCaseData(normalized)

    expect(useCaseInput.phoneNumber).toBeNull()
    expect(useCaseInput.email).toBe('novo-email@alfa.com')
    expect(useCaseInput.companyName).toBeUndefined()
    expect(useCaseInput.taxId).toBeUndefined()
  })

  it('maps internal client entity to legacy response payload', () => {
    const client: Client = {
      id: 10,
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
    }

    const legacyPayload = toLegacyClientPayload(client)

    expect(legacyPayload.razaoSocial).toBe(client.companyName)
    expect(legacyPayload.cnpj).toBe(client.taxId)
    expect(legacyPayload.telefone).toBe(client.phoneNumber)
    expect(legacyPayload.observacoes).toBe(client.notes)
    expect(legacyPayload.status).toBe(client.status)
  })
})
