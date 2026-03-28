import { t } from 'elysia'

export const successFlagSchema = t.Boolean()

export const errorMessageSchema = t.String()

export const createSuccessResponseSchema = (dataSchema: unknown) =>
  t.Object({
    success: successFlagSchema,
    data: dataSchema as never,
  })

export type ApiSuccessResponse<TData> = {
  success: boolean
  data: TData
}
