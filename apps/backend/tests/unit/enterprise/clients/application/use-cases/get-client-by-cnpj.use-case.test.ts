import { beforeEach, describe, expect, it } from 'bun:test'
import {
  GetClientByCnpjUseCase,
  GetClientByTaxIdUseCase,
} from '@/enterprise/clients/application/use-cases/get-client-by-cnpj.use-case'
import { ClientNotFoundError } from '@/enterprise/clients/domain/errors/client.errors'
import { createClient, resetClientFactory } from '../../../../factories/client.factory'
import { createMockClientRepository } from '../../../../mocks/client.repository.mock'

describe('GetClientByCnpjUseCase (re-export from get-client-by-tax-id)', () => {
  const mockRepo = createMockClientRepository()
  let useCase: GetClientByCnpjUseCase

  beforeEach(() => {
    mockRepo._reset()
    resetClientFactory()
    const taxIdUseCase = new GetClientByTaxIdUseCase(mockRepo)
    useCase = new GetClientByCnpjUseCase(taxIdUseCase)
  })

  it('delegates to GetClientByTaxIdUseCase', async () => {
    const client = createClient({ taxId: '11222333000181' })
    mockRepo._setFindByTaxIdResult(client)

    const result = await useCase.execute({ cnpj: '11.222.333/0001-81' })

    expect(result).toEqual(client)
    expect(mockRepo.findByTaxId).toHaveBeenCalledWith('11222333000181')
  })

  it('throws ClientNotFoundError when not found', async () => {
    mockRepo._setFindByTaxIdResult(null)

    await expect(useCase.execute({ cnpj: '11.222.333/0001-81' })).rejects.toBeInstanceOf(
      ClientNotFoundError
    )
  })
})
