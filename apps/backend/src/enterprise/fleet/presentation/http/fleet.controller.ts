import { Elysia, t } from 'elysia'
import { assertAuthenticatedUser } from '@/shared/infra/helpers/assert-authenticated-user'
import { extractFile, flexibleFileBody } from '@/shared/infra/helpers/flexible-file-body'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import type { CreateDriverData, Driver, UpdateDriverData } from '../../domain/driver/driver.entity'
import type { DriverWithExpiringCnh } from '../../domain/driver/driver.repository'
import type { Implement } from '../../domain/implement/implement.entity'
import type { Supply } from '../../domain/supply/supply.entity'
import { fleetPlugin } from '../../infrastructure/fleet.plugin'

function toLegacySupplyPayload(supply: Supply) {
  return {
    id: supply.id,
    fornecedor: supply.supplierName,
    data_hora: supply.suppliedAt,
    placa: supply.vehiclePlate,
    motorista: supply.driverName,
    km: supply.odometer,
    cliente: supply.clientName,
    cost_center_id: supply.costCenterId,
    anexos: supply.attachments,
    observacoes: supply.notes,
    status: supply.status,
    created_at: supply.createdAt,
    updated_at: supply.updatedAt,
  }
}

function toLegacyImplementPayload(implement: Implement) {
  return {
    id: implement.id,
    modelo: implement.model,
    montadora: implement.manufacturer,
    tipo: implement.type,
    placa: implement.plate,
    chassi: implement.chassis,
    renavam: implement.renavam,
    ano: implement.year,
    status_ipva: implement.ipvaStatus,
    data_vencimento: implement.ipvaValidUntil,
    status_antt: implement.anttStatus,
    data_vencimento2: implement.anttValidUntil,
    veiculo_id: implement.vehicleId,
    observacoes: implement.notes,
    status: implement.status,
    created_at: implement.createdAt,
    updated_at: implement.updatedAt,
  }
}

function documentStatusToLegacy(status: string | null | undefined): string | null {
  if (!status) return null
  if (status === 'Em dia') return 'Pago'
  if (status === 'Vencido') return 'Pendente'
  if (status === 'Não possui') return 'Isento'
  return status
}

function toLegacyVehiclePayload(vehicle: {
  id: string
  plate: string
  chassis: string
  type: string
  category?: string | null
  model: string
  manufactureYear: number
  modelYear: number
  ipvaStatus?: string | null
  ipvaValidUntil?: Date | null
  anttStatus?: string | null
  anttValidUntil?: Date | null
  tachographStatus?: string | null
  tachographValidUntil?: Date | null
  createdAt: Date
  updatedAt: Date
  deletedAt?: Date | null
}) {
  return {
    id: vehicle.id,
    placa: vehicle.plate,
    chassi: vehicle.chassis,
    marca: vehicle.type,
    montadora: vehicle.category,
    modelo: vehicle.model,
    ano: vehicle.manufactureYear,
    status_ipva: documentStatusToLegacy(vehicle.ipvaStatus),
    data_vencimento: vehicle.ipvaValidUntil,
    status_antt: documentStatusToLegacy(vehicle.anttStatus),
    data_vencimento2: vehicle.anttValidUntil,
    status_tacografo: documentStatusToLegacy(vehicle.tachographStatus),
    data_vencimento3: vehicle.tachographValidUntil,
    observacoes: null,
    status: vehicle.deletedAt ? 'Inativo' : 'Ativo',
    created_at: vehicle.createdAt,
    updated_at: vehicle.updatedAt,
  }
}

type LegacyDriverPayload = {
  id: string
  nome: string
  cpf: string
  cnh: string
  numcnh: string
  vencimento_cnh: Date | null
  telefone?: string | null
  email?: string | null
  laudo_toxicologico: string
  mopp: string
  vencimento_mopp: null
  vencimento_laudo: null
  observacoes: string | null
  status: Driver['status']
  created_at: Date
  updated_at: Date
}

type LegacyCreateDriverPayload = {
  nome: string
  cpf: string
  cnh: string
  numcnh?: string
  vencimento_cnh?: string | Date | null
  telefone?: string | null
  email?: string | null
  password?: string | null
}

type LegacyUpdateDriverPayload = Partial<LegacyCreateDriverPayload>

function toLegacyDriverPayload(driver: Driver): LegacyDriverPayload {
  return {
    id: driver.id,
    nome: driver.name,
    cpf: driver.cpf,
    cnh: driver.cnhCategory,
    numcnh: driver.cnh,
    vencimento_cnh: driver.cnhValidUntil,
    telefone: driver.phone,
    email: driver.email,
    laudo_toxicologico: 'Aprovado',
    mopp: 'Nao Aplicável',
    vencimento_mopp: null,
    vencimento_laudo: null,
    observacoes: null,
    status: driver.status,
    created_at: driver.createdAt,
    updated_at: driver.updatedAt,
  }
}

function parseDate(val: string | Date | null | undefined): Date | null {
  if (val == null) return null
  if (val instanceof Date) return val
  const d = new Date(val)
  return Number.isNaN(d.getTime()) ? null : d
}

function toCreateDriverInput(payload: LegacyCreateDriverPayload): CreateDriverData {
  return {
    name: payload.nome,
    cpf: payload.cpf,
    cnh: payload.numcnh ?? payload.cnh,
    cnhCategory: payload.cnh as CreateDriverData['cnhCategory'],
    cnhValidUntil: parseDate(payload.vencimento_cnh),
    phone: payload.telefone,
    email: payload.email,
  }
}

function toUpdateDriverInput(payload: LegacyUpdateDriverPayload): UpdateDriverData {
  return {
    name: payload.nome,
    cpf: payload.cpf,
    cnh: payload.numcnh ?? payload.cnh,
    cnhCategory: payload.cnh as UpdateDriverData['cnhCategory'],
    cnhValidUntil: parseDate(payload.vencimento_cnh),
    phone: payload.telefone,
    email: payload.email,
  }
}

function toLegacyExpiringCnhPayload(entry: DriverWithExpiringCnh) {
  return {
    driver: toLegacyDriverPayload(entry.driver),
    vencimento_cnh: entry.cnhValidUntil,
    days_until_expiration: entry.daysUntilExpiration,
  }
}

export const fleetController = new Elysia({ prefix: '/fleet' })
  .use(fleetPlugin)
  .use(authPlugin)
  .group('/vehicles', (app) =>
    app
      .post(
        '/',
        async ({ fleet, body }) => {
          const vehicle = await fleet.useCases.createVehicle.execute({
            plate: body.placa,
            chassis: body.chassi,
            type: body.marca,
            category: body.montadora,
            model: body.modelo,
            manufactureYear: body.ano ?? 0,
            modelYear: body.ano ?? 0,
            ipvaValidUntil: parseDate(body.data_vencimento),
            anttValidUntil: parseDate(body.data_vencimento2),
            tachographValidUntil: parseDate(body.data_vencimento3),
          })
          return { success: true, data: toLegacyVehiclePayload(vehicle) }
        },
        {
          requireAuth: true,
          requirePermission: ['create_fleet'],
          body: t.Object({
            placa: t.String(),
            chassi: t.String(),
            marca: t.String(),
            montadora: t.Optional(t.String()),
            modelo: t.String(),
            ano: t.Optional(t.Number()),
            renavam: t.Optional(t.String()),
            status_ipva: t.Optional(t.String()),
            status_antt: t.Optional(t.String()),
            status_tacografo: t.Optional(t.String()),
            data_vencimento: t.Optional(t.Union([t.Date(), t.String(), t.Null()])),
            data_vencimento2: t.Optional(t.Union([t.Date(), t.String(), t.Null()])),
            data_vencimento3: t.Optional(t.Union([t.Date(), t.String(), t.Null()])),
            observacoes: t.Optional(t.Nullable(t.String())),
            status: t.Optional(t.String()),
          }),
        }
      )

      .get(
        '/expiring-documents',
        async ({ fleet, query }) => {
          const docs = await fleet.useCases.getExpiringDocuments.execute({
            daysUntilExpiration: query.days ?? 30,
          })
          return {
            success: true,
            data: docs.map((doc) => ({
              ...doc,
              vehicle: toLegacyVehiclePayload(doc.vehicle),
            })),
          }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          query: t.Object({
            days: t.Optional(t.Numeric()),
          }),
        }
      )

      .get(
        '/',
        async ({ fleet, query }) => {
          const vehicles = await fleet.useCases.listVehicles.execute({
            type: query.tipo,
            category: query.categoria,
            limit: query.limit,
            offset: query.offset ?? query.skip ?? 0,
          })
          return { success: true, data: vehicles.map(toLegacyVehiclePayload) }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          query: t.Object({
            tipo: t.Optional(t.String()),
            categoria: t.Optional(t.String()),
            limit: t.Optional(t.Numeric()),
            offset: t.Optional(t.Numeric()),
            skip: t.Optional(t.Numeric({ minimum: 0 })),
          }),
        }
      )

      .get(
        '/:id',
        async ({ fleet, params }) => {
          const vehicle = await fleet.useCases.getVehicle.execute({
            vehicleId: params.id,
          })
          return { success: true, data: toLegacyVehiclePayload(vehicle) }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.String(),
          }),
        }
      )

      .get(
        '/placa/:placa',
        async ({ fleet, params }) => {
          const vehicle = await fleet.useCases.getVehicleByPlate.execute({
            plate: params.placa,
          })
          return { success: true, data: vehicle ? toLegacyVehiclePayload(vehicle) : null }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            placa: t.String(),
          }),
        }
      )

      .put(
        '/:id',
        async ({ fleet, params, body }) => {
          const vehicle = await fleet.useCases.updateVehicle.execute({
            vehicleId: params.id,
            data: {
              plate: body.placa,
              chassis: body.chassi,
              type: body.marca,
              category: body.montadora,
              model: body.modelo,
              manufactureYear: body.ano,
              modelYear: body.ano,
              ipvaValidUntil: parseDate(body.data_vencimento),
              anttValidUntil: parseDate(body.data_vencimento2),
              tachographValidUntil: parseDate(body.data_vencimento3),
            },
          })
          return { success: true, data: toLegacyVehiclePayload(vehicle) }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.String(),
          }),
          body: t.Object({
            placa: t.Optional(t.String()),
            chassi: t.Optional(t.String()),
            marca: t.Optional(t.String()),
            montadora: t.Optional(t.String()),
            modelo: t.Optional(t.String()),
            ano: t.Optional(t.Number()),
            renavam: t.Optional(t.String()),
            status_ipva: t.Optional(t.String()),
            status_antt: t.Optional(t.String()),
            status_tacografo: t.Optional(t.String()),
            data_vencimento: t.Optional(t.Union([t.Date(), t.String(), t.Null()])),
            data_vencimento2: t.Optional(t.Union([t.Date(), t.String(), t.Null()])),
            data_vencimento3: t.Optional(t.Union([t.Date(), t.String(), t.Null()])),
            observacoes: t.Optional(t.Nullable(t.String())),
            status: t.Optional(t.String()),
          }),
        }
      )

      .delete(
        '/:id',
        async ({ fleet, params }) => {
          await fleet.useCases.deleteVehicle.execute({
            vehicleId: params.id,
          })
          return { success: true, message: 'Vehicle deleted successfully' }
        },
        {
          requireAuth: true,
          requirePermission: ['delete_fleet'],
          params: t.Object({
            id: t.String(),
          }),
        }
      )

      .patch(
        '/:id/document-status',
        async ({ fleet, params, body }) => {
          const vehicle = await fleet.useCases.updateDocumentStatus.execute({
            vehicleId: params.id,
            documentType: body.documentType,
            validUntil: body.validUntil,
          })
          return { success: true, data: toLegacyVehiclePayload(vehicle) }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.String(),
          }),
          body: t.Object({
            documentType: t.Union([t.Literal('ipva'), t.Literal('antt'), t.Literal('tacografo')]),
            validUntil: t.Union([t.Date(), t.Null()]),
          }),
        }
      )

      .get(
        '/:id/attachments',
        async ({ fleet, params, query }) => {
          const result = await fleet.useCases.listVehicleAttachments.execute({
            vehicleId: params.id,
            limit: query.limit,
            offset: query.offset,
          })

          return { success: true, data: result }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          query: t.Object({
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 })),
            offset: t.Optional(t.Numeric({ minimum: 0 })),
          }),
        }
      )

      .post(
        '/:id/attachments',
        async ({ fleet, params, body }) => {
          const attachment = await fleet.useCases.uploadVehicleAttachment.execute({
            vehicleId: params.id,
            file: extractFile(body),
            description: body.description,
          })

          return { success: true, data: attachment }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          body: flexibleFileBody,
        }
      )

      .get(
        '/:id/attachments/:attachmentId/download',
        async ({ fleet, params, set }) => {
          const result = await fleet.useCases.downloadVehicleAttachment.execute({
            vehicleId: params.id,
            attachmentId: params.attachmentId,
          })

          set.headers['Content-Type'] = result.mimeType
          set.headers['Content-Disposition'] = `attachment; filename="${result.filename}"`

          return result.data
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.Numeric(),
            attachmentId: t.Numeric(),
          }),
        }
      )

      .delete(
        '/:id/attachments/:attachmentId',
        async ({ fleet, params }) => {
          await fleet.useCases.deleteVehicleAttachment.execute({
            vehicleId: params.id,
            attachmentId: params.attachmentId,
          })

          return { success: true, message: 'Attachment deleted successfully' }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.Numeric(),
            attachmentId: t.Numeric(),
          }),
        }
      )

      .get(
        '/:id/comments',
        async ({ fleet, params, query }) => {
          const result = await fleet.useCases.listVehicleComments.execute({
            vehicleId: params.id,
            limit: query.limit,
            offset: query.offset,
          })

          return { success: true, data: result }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          query: t.Object({
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 })),
            offset: t.Optional(t.Numeric({ minimum: 0 })),
          }),
        }
      )

      .post(
        '/:id/comments',
        async ({ fleet, params, body, user }) => {
          assertAuthenticatedUser(user)
          const comment = await fleet.useCases.createVehicleComment.execute({
            text: body.text,
            vehicleId: params.id,
            userId: user.id,
          })

          return { success: true, data: comment }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          body: t.Object({
            text: t.String({ minLength: 1, maxLength: 2000 }),
          }),
        }
      )
  )
  .group('/drivers', (app) =>
    app
      .post(
        '/',
        async ({ fleet, body }) => {
          const driver = await fleet.useCases.createDriver.execute(toCreateDriverInput(body))
          return { success: true, data: toLegacyDriverPayload(driver) }
        },
        {
          requireAuth: true,
          requirePermission: ['create_fleet'],
          body: t.Object({
            nome: t.String(),
            cpf: t.String(),
            cnh: t.Union([
              t.Literal('A'),
              t.Literal('B'),
              t.Literal('C'),
              t.Literal('D'),
              t.Literal('E'),
              t.Literal('AB'),
              t.Literal('AC'),
              t.Literal('AD'),
              t.Literal('AE'),
            ]),
            numcnh: t.Optional(t.String()),
            vencimento_cnh: t.Optional(t.Union([t.Date(), t.String(), t.Null()])),
            telefone: t.Optional(t.Union([t.String(), t.Null()])),
            email: t.Optional(t.Union([t.String(), t.Null()])),
            password: t.Optional(t.Union([t.String(), t.Null()])),
          }),
        }
      )

      .get(
        '/expiring-cnh',
        async ({ fleet, query }) => {
          const drivers = await fleet.useCases.getExpiringCnh.execute({
            daysUntilExpiration: query.days ?? 30,
          })
          return { success: true, data: drivers.map(toLegacyExpiringCnhPayload) }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          query: t.Object({
            days: t.Optional(t.Numeric()),
          }),
        }
      )

      .get(
        '/',
        async ({ fleet, query }) => {
          const drivers = await fleet.useCases.listDrivers.execute({
            ...query,
            offset: query.offset ?? query.skip ?? 0,
          })
          return { success: true, data: drivers.map(toLegacyDriverPayload) }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          query: t.Object({
            cnhCategory: t.Optional(
              t.Union([
                t.Literal('A'),
                t.Literal('B'),
                t.Literal('C'),
                t.Literal('D'),
                t.Literal('E'),
                t.Literal('AB'),
                t.Literal('AC'),
                t.Literal('AD'),
                t.Literal('AE'),
              ])
            ),
            cnhStatus: t.Optional(
              t.Union([t.Literal('Em dia'), t.Literal('Vencido'), t.Literal('Não possui')])
            ),
            limit: t.Optional(t.Numeric()),
            offset: t.Optional(t.Numeric()),
            skip: t.Optional(t.Numeric({ minimum: 0 })),
          }),
        }
      )

      .get(
        '/:id',
        async ({ fleet, params }) => {
          const driver = await fleet.useCases.getDriver.execute({
            driverId: params.id,
          })
          return { success: true, data: toLegacyDriverPayload(driver) }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.String(),
          }),
        }
      )

      .get(
        '/cpf/:cpf',
        async ({ fleet, params }) => {
          const driver = await fleet.useCases.getDriverByCpf.execute({
            cpf: params.cpf,
          })
          return { success: true, data: toLegacyDriverPayload(driver) }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            cpf: t.String(),
          }),
        }
      )

      .put(
        '/:id',
        async ({ fleet, params, body }) => {
          const driver = await fleet.useCases.updateDriver.execute({
            driverId: params.id,
            data: toUpdateDriverInput(body),
          })
          return { success: true, data: toLegacyDriverPayload(driver) }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.String(),
          }),
          body: t.Object({
            nome: t.Optional(t.String()),
            cpf: t.Optional(t.String()),
            cnh: t.Optional(
              t.Union([
                t.Literal('A'),
                t.Literal('B'),
                t.Literal('C'),
                t.Literal('D'),
                t.Literal('E'),
                t.Literal('AB'),
                t.Literal('AC'),
                t.Literal('AD'),
                t.Literal('AE'),
              ])
            ),
            numcnh: t.Optional(t.String()),
            vencimento_cnh: t.Optional(t.Union([t.Date(), t.String(), t.Null()])),
            telefone: t.Optional(t.Union([t.String(), t.Null()])),
            email: t.Optional(t.Union([t.String(), t.Null()])),
            password: t.Optional(t.Union([t.String(), t.Null()])),
          }),
        }
      )

      .delete(
        '/:id',
        async ({ fleet, params }) => {
          await fleet.useCases.deleteDriver.execute({
            driverId: params.id,
          })
          return { success: true, message: 'Driver deleted successfully' }
        },
        {
          requireAuth: true,
          requirePermission: ['delete_fleet'],
          params: t.Object({
            id: t.String(),
          }),
        }
      )

      .get(
        '/:id/attachments',
        async ({ fleet, params, query }) => {
          const result = await fleet.useCases.listDriverAttachments.execute({
            driverId: params.id,
            limit: query.limit,
            offset: query.offset,
          })

          return { success: true, data: result }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          query: t.Object({
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 })),
            offset: t.Optional(t.Numeric({ minimum: 0 })),
          }),
        }
      )

      .post(
        '/:id/attachments',
        async ({ fleet, params, body }) => {
          const attachment = await fleet.useCases.uploadDriverAttachment.execute({
            driverId: params.id,
            file: extractFile(body),
            description: body.description,
          })

          return { success: true, data: attachment }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          body: flexibleFileBody,
        }
      )

      .get(
        '/:id/attachments/:attachmentId/download',
        async ({ fleet, params, set }) => {
          const result = await fleet.useCases.downloadDriverAttachment.execute({
            driverId: params.id,
            attachmentId: params.attachmentId,
          })

          set.headers['Content-Type'] = result.mimeType
          set.headers['Content-Disposition'] = `attachment; filename="${result.filename}"`

          return result.data
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.Numeric(),
            attachmentId: t.Numeric(),
          }),
        }
      )

      .delete(
        '/:id/attachments/:attachmentId',
        async ({ fleet, params }) => {
          await fleet.useCases.deleteDriverAttachment.execute({
            driverId: params.id,
            attachmentId: params.attachmentId,
          })

          return { success: true, message: 'Attachment deleted successfully' }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.Numeric(),
            attachmentId: t.Numeric(),
          }),
        }
      )

      .get(
        '/:id/comments',
        async ({ fleet, params, query }) => {
          const result = await fleet.useCases.listDriverComments.execute({
            driverId: params.id,
            limit: query.limit,
            offset: query.offset,
          })

          return { success: true, data: result }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          query: t.Object({
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 })),
            offset: t.Optional(t.Numeric({ minimum: 0 })),
          }),
        }
      )

      .post(
        '/:id/comments',
        async ({ fleet, params, body, user }) => {
          assertAuthenticatedUser(user)
          const comment = await fleet.useCases.createDriverComment.execute({
            text: body.text,
            driverId: params.id,
            userId: user.id,
          })

          return { success: true, data: comment }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          body: t.Object({
            text: t.String({ minLength: 1, maxLength: 2000 }),
          }),
        }
      )
  )
  .group('/implements', (app) =>
    app
      .post(
        '/',
        async ({ fleet, body }) => {
          const implement = await fleet.useCases.createImplement.execute({
            model: body.modelo,
            manufacturer: body.montadora,
            type: body.tipo,
            plate: body.placa,
            chassis: body.chassi,
            renavam: body.renavam,
            year: body.ano,
            ipvaValidUntil: body.ipvaValidUntil,
            anttValidUntil: body.anttValidUntil,
            vehicleId: body.veiculoId,
            notes: body.observacoes,
          })
          return { success: true, data: toLegacyImplementPayload(implement) }
        },
        {
          requireAuth: true,
          requirePermission: ['create_fleet'],
          body: t.Object({
            modelo: t.Optional(t.Union([t.String(), t.Null()])),
            montadora: t.Optional(t.Union([t.String(), t.Null()])),
            tipo: t.Optional(t.Union([t.String(), t.Null()])),
            placa: t.Optional(t.Union([t.String(), t.Null()])),
            chassi: t.String(),
            renavam: t.Optional(t.Union([t.String(), t.Null()])),
            ano: t.Optional(t.Union([t.Number(), t.Null()])),
            ipvaValidUntil: t.Optional(t.Union([t.Date(), t.Null()])),
            anttValidUntil: t.Optional(t.Union([t.Date(), t.Null()])),
            veiculoId: t.Optional(t.Union([t.String(), t.Null()])),
            observacoes: t.Optional(t.Union([t.String(), t.Null()])),
          }),
        }
      )

      .get(
        '/expiring-documents',
        async ({ fleet, query }) => {
          const docs = await fleet.useCases.getExpiringImplementDocuments.execute({
            daysUntilExpiration: query.days ?? 30,
          })
          return {
            success: true,
            data: docs.map((doc) => ({
              ...doc,
              implement: toLegacyImplementPayload(doc.implement),
            })),
          }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          query: t.Object({
            days: t.Optional(t.Numeric()),
          }),
        }
      )

      .get(
        '/',
        async ({ fleet, query }) => {
          const implementsList = await fleet.useCases.listImplements.execute({
            type: query.tipo,
            status: query.status,
            vehicleId: query.veiculoId,
            limit: query.limit,
            offset: query.offset ?? query.skip ?? 0,
          })
          return { success: true, data: implementsList.map(toLegacyImplementPayload) }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          query: t.Object({
            tipo: t.Optional(t.String()),
            status: t.Optional(t.Union([t.Literal('Ativo'), t.Literal('Inativo')])),
            veiculoId: t.Optional(t.String()),
            limit: t.Optional(t.Numeric()),
            offset: t.Optional(t.Numeric()),
            skip: t.Optional(t.Numeric({ minimum: 0 })),
          }),
        }
      )

      .get(
        '/:id',
        async ({ fleet, params }) => {
          const implement = await fleet.useCases.getImplement.execute({
            implementId: params.id,
          })
          return { success: true, data: toLegacyImplementPayload(implement) }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.String(),
          }),
        }
      )

      .get(
        '/chassis/:chassi',
        async ({ fleet, params }) => {
          const implement = await fleet.useCases.getImplementByChassis.execute({
            chassis: params.chassi,
          })
          return { success: true, data: toLegacyImplementPayload(implement) }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            chassi: t.String(),
          }),
        }
      )

      .put(
        '/:id',
        async ({ fleet, params, body }) => {
          const implement = await fleet.useCases.updateImplement.execute({
            implementId: params.id,
            data: {
              model: body.modelo,
              manufacturer: body.montadora,
              type: body.tipo,
              plate: body.placa,
              chassis: body.chassi,
              renavam: body.renavam,
              year: body.ano,
              ipvaValidUntil: body.ipvaValidUntil,
              anttValidUntil: body.anttValidUntil,
              vehicleId: body.veiculoId,
              notes: body.observacoes,
            },
          })
          return { success: true, data: toLegacyImplementPayload(implement) }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.String(),
          }),
          body: t.Object({
            modelo: t.Optional(t.Union([t.String(), t.Null()])),
            montadora: t.Optional(t.Union([t.String(), t.Null()])),
            tipo: t.Optional(t.Union([t.String(), t.Null()])),
            placa: t.Optional(t.Union([t.String(), t.Null()])),
            chassi: t.Optional(t.String()),
            renavam: t.Optional(t.Union([t.String(), t.Null()])),
            ano: t.Optional(t.Union([t.Number(), t.Null()])),
            ipvaValidUntil: t.Optional(t.Union([t.Date(), t.Null()])),
            anttValidUntil: t.Optional(t.Union([t.Date(), t.Null()])),
            veiculoId: t.Optional(t.Union([t.String(), t.Null()])),
            observacoes: t.Optional(t.Union([t.String(), t.Null()])),
          }),
        }
      )

      .delete(
        '/:id',
        async ({ fleet, params }) => {
          await fleet.useCases.deleteImplement.execute({
            implementId: params.id,
          })
          return { success: true, message: 'Implement deleted successfully' }
        },
        {
          requireAuth: true,
          requirePermission: ['delete_fleet'],
          params: t.Object({
            id: t.String(),
          }),
        }
      )

      .get(
        '/:id/attachments',
        async ({ fleet, params, query }) => {
          const result = await fleet.useCases.listImplementAttachments.execute({
            implementId: params.id,
            limit: query.limit,
            offset: query.offset,
          })

          return { success: true, data: result }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          query: t.Object({
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 })),
            offset: t.Optional(t.Numeric({ minimum: 0 })),
          }),
        }
      )

      .post(
        '/:id/attachments',
        async ({ fleet, params, body }) => {
          const attachment = await fleet.useCases.uploadImplementAttachment.execute({
            implementId: params.id,
            file: extractFile(body),
            description: body.description,
          })

          return { success: true, data: attachment }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          body: flexibleFileBody,
        }
      )

      .get(
        '/:id/attachments/:attachmentId/download',
        async ({ fleet, params, set }) => {
          const result = await fleet.useCases.downloadImplementAttachment.execute({
            implementId: params.id,
            attachmentId: params.attachmentId,
          })

          set.headers['Content-Type'] = result.mimeType
          set.headers['Content-Disposition'] = `attachment; filename="${result.filename}"`

          return result.data
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.Numeric(),
            attachmentId: t.Numeric(),
          }),
        }
      )

      .delete(
        '/:id/attachments/:attachmentId',
        async ({ fleet, params }) => {
          await fleet.useCases.deleteImplementAttachment.execute({
            implementId: params.id,
            attachmentId: params.attachmentId,
          })

          return { success: true, message: 'Attachment deleted successfully' }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.Numeric(),
            attachmentId: t.Numeric(),
          }),
        }
      )
  )
  .group('/supplies', (app) =>
    app
      .post(
        '/',
        async ({ fleet, body }) => {
          const suppliedAt = body.dataHora instanceof Date ? body.dataHora : new Date(body.dataHora)

          const supply = await fleet.useCases.createSupply.execute({
            supplierName: body.fornecedor,
            suppliedAt,
            vehiclePlate: body.placa,
            driverName: body.motorista,
            odometer: body.km,
            clientName: body.cliente,
            costCenterId: body.costCenterId,
            attachments: body.anexos,
            notes: body.observacoes,
            status: body.status,
          })

          return { success: true, data: toLegacySupplyPayload(supply) }
        },
        {
          requireAuth: true,
          requirePermission: ['create_fleet'],
          body: t.Object({
            fornecedor: t.String(),
            dataHora: t.Union([t.Date(), t.String()]),
            placa: t.String(),
            motorista: t.String(),
            km: t.String(),
            cliente: t.Optional(t.Union([t.String(), t.Null()])),
            costCenterId: t.Optional(t.Union([t.String(), t.Null()])),
            anexos: t.Optional(t.Union([t.String(), t.Null()])),
            observacoes: t.Optional(t.Union([t.String(), t.Null()])),
            status: t.Optional(t.Union([t.Literal('Ativo'), t.Literal('Inativo')])),
          }),
        }
      )

      .get(
        '/',
        async ({ fleet, query }) => {
          const result = await fleet.useCases.listSupplies.execute({
            status: query.status,
            search: query.search,
            limit: query.limit,
            offset: query.offset ?? query.skip ?? 0,
          })

          return { success: true, data: result.supplies.map(toLegacySupplyPayload) }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          query: t.Object({
            status: t.Optional(t.Union([t.Literal('Ativo'), t.Literal('Inativo')])),
            search: t.Optional(t.String()),
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 })),
            offset: t.Optional(t.Numeric({ minimum: 0 })),
            skip: t.Optional(t.Numeric({ minimum: 0 })),
          }),
        }
      )

      .get(
        '/:id/attachments',
        async ({ fleet, params, query }) => {
          const result = await fleet.useCases.listSupplyAttachments.execute({
            supplyId: params.id,
            limit: query.limit,
            offset: query.offset,
          })

          return { success: true, data: result }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          query: t.Object({
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 })),
            offset: t.Optional(t.Numeric({ minimum: 0 })),
          }),
        }
      )

      .post(
        '/:id/attachments',
        async ({ fleet, params, body }) => {
          const attachment = await fleet.useCases.uploadSupplyAttachment.execute({
            supplyId: params.id,
            file: extractFile(body),
            description: body.description,
          })

          return { success: true, data: attachment }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          body: flexibleFileBody,
        }
      )

      .get(
        '/:id/attachments/:attachmentId/download',
        async ({ fleet, params, set }) => {
          const result = await fleet.useCases.downloadSupplyAttachment.execute({
            supplyId: params.id,
            attachmentId: params.attachmentId,
          })

          set.headers['Content-Type'] = result.mimeType
          set.headers['Content-Disposition'] = `attachment; filename="${result.filename}"`

          return result.data
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.Numeric(),
            attachmentId: t.Numeric(),
          }),
        }
      )

      .delete(
        '/:id/attachments/:attachmentId',
        async ({ fleet, params }) => {
          await fleet.useCases.deleteSupplyAttachment.execute({
            supplyId: params.id,
            attachmentId: params.attachmentId,
          })

          return { success: true, message: 'Attachment deleted successfully' }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.Numeric(),
            attachmentId: t.Numeric(),
          }),
        }
      )

      .get(
        '/:id/comments',
        async ({ fleet, params, query }) => {
          const result = await fleet.useCases.listSupplyComments.execute({
            supplyId: params.id,
            limit: query.limit,
            offset: query.offset,
          })

          return { success: true, data: result }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          query: t.Object({
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 })),
            offset: t.Optional(t.Numeric({ minimum: 0 })),
          }),
        }
      )

      .post(
        '/:id/comments',
        async ({ fleet, params, body, user }) => {
          assertAuthenticatedUser(user)
          const comment = await fleet.useCases.createSupplyComment.execute({
            text: body.text,
            supplyId: params.id,
            userId: user.id,
          })

          return { success: true, data: comment }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          body: t.Object({
            text: t.String({ minLength: 1, maxLength: 2000 }),
          }),
        }
      )

      .get(
        '/:id',
        async ({ fleet, params }) => {
          const supply = await fleet.useCases.getSupply.execute({
            supplyId: params.id,
          })

          return { success: true, data: toLegacySupplyPayload(supply) }
        },
        {
          requireAuth: true,
          requirePermission: ['view_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
        }
      )

      .put(
        '/:id',
        async ({ fleet, params, body }) => {
          const suppliedAt =
            body.dataHora === undefined
              ? undefined
              : body.dataHora instanceof Date
                ? body.dataHora
                : new Date(body.dataHora)

          const supply = await fleet.useCases.updateSupply.execute({
            supplyId: params.id,
            data: {
              supplierName: body.fornecedor,
              suppliedAt,
              vehiclePlate: body.placa,
              driverName: body.motorista,
              odometer: body.km,
              clientName: body.cliente,
              costCenterId: body.costCenterId,
              attachments: body.anexos,
              notes: body.observacoes,
              status: body.status,
            },
          })

          return { success: true, data: toLegacySupplyPayload(supply) }
        },
        {
          requireAuth: true,
          requirePermission: ['edit_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
          body: t.Object({
            fornecedor: t.Optional(t.String()),
            dataHora: t.Optional(t.Union([t.Date(), t.String()])),
            placa: t.Optional(t.String()),
            motorista: t.Optional(t.String()),
            km: t.Optional(t.String()),
            cliente: t.Optional(t.Union([t.String(), t.Null()])),
            costCenterId: t.Optional(t.Union([t.String(), t.Null()])),
            anexos: t.Optional(t.Union([t.String(), t.Null()])),
            observacoes: t.Optional(t.Union([t.String(), t.Null()])),
            status: t.Optional(t.Union([t.Literal('Ativo'), t.Literal('Inativo')])),
          }),
        }
      )
      .delete(
        '/:id',
        async ({ fleet, params }) => {
          await fleet.useCases.deleteSupply.execute({
            supplyId: params.id,
          })

          return { success: true, message: 'Supply deleted successfully' }
        },
        {
          requireAuth: true,
          requirePermission: ['delete_fleet'],
          params: t.Object({
            id: t.Numeric(),
          }),
        }
      )
  )
