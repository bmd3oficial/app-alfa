import { describe, expect, it } from 'bun:test'
import type { Supplier } from '@/enterprise/suppliers/domain/supplier.entity'
import {
  toCreateSupplierUseCaseInput,
  toInternalCreateSupplierInput,
  toInternalListSuppliersInput,
  toInternalUpdateSupplierInput,
  toLegacySupplierPayload,
  toListSuppliersUseCaseInput,
  toUpdateSupplierUseCaseData,
} from '@/enterprise/suppliers/presentation/http/suppliers-compat.mapper'

describe('Suppliers HTTP compatibility mapper', () => {
  it('maps legacy create payload to normalized input and back to use-case input', () => {
    const legacyPayload = {
      tipoPessoa: 'Juridica' as const,
      razaoSocial: 'Fornecedor Alfa LTDA',
      nomeFantasia: 'Alfa Pecas',
      documento: '12.345.678/0001-99',
      inscricaoEstadual: '123456789',
      inscricaoMunicipal: '987654321',
      endereco: 'Rua A',
      numero: '100',
      complemento: 'Galpao 2',
      bairro: 'Centro',
      cidade: 'Sao Paulo',
      estado: 'SP',
      cep: '01001-000',
      email: 'contato@alfa.com',
      telefone: '(11) 3000-0000',
      celular: '(11) 98888-0000',
      contatoResponsavel: 'Maria Silva',
      banco: 'Banco Alfa',
      agencia: '1234',
      conta: '56789-0',
      tipoConta: 'Corrente' as const,
      pix: 'contato@alfa.com',
      categoria: 'Pecas',
      observacoes: 'Fornecedor homologado',
      status: 'Ativo' as const,
    }

    const normalized = toInternalCreateSupplierInput(legacyPayload)
    const useCaseInput = toCreateSupplierUseCaseInput(normalized)

    expect(useCaseInput).toEqual({
      personType: legacyPayload.tipoPessoa,
      companyName: legacyPayload.razaoSocial,
      tradeName: legacyPayload.nomeFantasia,
      document: legacyPayload.documento,
      stateRegistration: legacyPayload.inscricaoEstadual,
      municipalRegistration: legacyPayload.inscricaoMunicipal,
      address: legacyPayload.endereco,
      addressNumber: legacyPayload.numero,
      addressComplement: legacyPayload.complemento,
      neighborhood: legacyPayload.bairro,
      city: legacyPayload.cidade,
      state: legacyPayload.estado,
      postalCode: legacyPayload.cep,
      email: legacyPayload.email,
      phoneNumber: legacyPayload.telefone,
      mobileNumber: legacyPayload.celular,
      responsibleContact: legacyPayload.contatoResponsavel,
      bankName: legacyPayload.banco,
      bankBranch: legacyPayload.agencia,
      bankAccount: legacyPayload.conta,
      accountType: legacyPayload.tipoConta,
      pixKey: legacyPayload.pix,
      category: legacyPayload.categoria,
      notes: legacyPayload.observacoes,
      status: legacyPayload.status,
    })
  })

  it('maps partial legacy update payload while preserving explicit nulls', () => {
    const legacyPayload = {
      telefone: null,
      categoria: 'Servicos',
      email: 'novo-contato@alfa.com',
    }

    const normalized = toInternalUpdateSupplierInput(legacyPayload)
    const useCaseInput = toUpdateSupplierUseCaseData(normalized)

    expect(useCaseInput.phoneNumber).toBeNull()
    expect(useCaseInput.category).toBe('Servicos')
    expect(useCaseInput.email).toBe('novo-contato@alfa.com')
    expect(useCaseInput.companyName).toBeUndefined()
  })

  it('maps legacy list query to normalized input and back to use-case input', () => {
    const query = {
      limit: 20,
      offset: 10,
      search: 'alfa',
      status: 'Ativo' as const,
      categoria: 'Pecas',
    }

    const normalized = toInternalListSuppliersInput(query)
    const useCaseInput = toListSuppliersUseCaseInput(normalized)

    expect(useCaseInput).toEqual({
      limit: query.limit,
      offset: query.offset,
      search: query.search,
      status: query.status,
      category: query.categoria,
    })
  })

  it('maps internal supplier entity to legacy response payload', () => {
    const supplier: Supplier = {
      id: 7,
      personType: 'Juridica',
      companyName: 'Fornecedor Alfa LTDA',
      tradeName: 'Alfa Pecas',
      document: '12345678000199',
      stateRegistration: '123456789',
      municipalRegistration: '987654321',
      address: 'Rua A',
      addressNumber: '100',
      addressComplement: 'Galpao 2',
      neighborhood: 'Centro',
      city: 'Sao Paulo',
      state: 'SP',
      postalCode: '01001-000',
      email: 'contato@alfa.com',
      phoneNumber: '(11) 3000-0000',
      mobileNumber: '(11) 98888-0000',
      responsibleContact: 'Maria Silva',
      bankName: 'Banco Alfa',
      bankBranch: '1234',
      bankAccount: '56789-0',
      accountType: 'Corrente',
      pixKey: 'contato@alfa.com',
      category: 'Pecas',
      notes: 'Fornecedor homologado',
      status: 'Ativo',
      createdAt: new Date('2026-01-10T10:00:00.000Z'),
      updatedAt: new Date('2026-01-11T10:00:00.000Z'),
    }

    const legacyPayload = toLegacySupplierPayload(supplier)

    expect(legacyPayload.razaoSocial).toBe(supplier.companyName)
    expect(legacyPayload.nomeFantasia).toBe(supplier.tradeName)
    expect(legacyPayload.documento).toBe(supplier.document)
    expect(legacyPayload.contatoResponsavel).toBe(supplier.responsibleContact)
    expect(legacyPayload.categoria).toBe(supplier.category)
    expect(legacyPayload.status).toBe(supplier.status)
  })
})
