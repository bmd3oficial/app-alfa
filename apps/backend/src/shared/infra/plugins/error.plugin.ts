import { Elysia, ValidationError as ElysiaValidationError } from 'elysia'
import { ZodError } from 'zod'
import {
  ConflictError,
  DomainError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '@/shared/errors/domain-error'
import { FileValidationError } from '@/shared/infra/services/file-storage.service'

/**
 * Type representing domain error shape for duck typing.
 * More reliable than instanceof across module boundaries.
 */
interface DomainErrorLike {
  message: string
  code: string
  name: string
}

/**
 * Extended domain error shape that includes optional field for validation errors.
 */
interface ValidationErrorLike extends DomainErrorLike {
  field?: string
}

/**
 * Type guard using duck typing - more reliable than instanceof across module boundaries.
 * Uses safe property checking without type assertions.
 */
function isDomainErrorLike(error: unknown): error is DomainErrorLike {
  if (!(error instanceof Error)) {
    return false
  }
  if (!('code' in error)) {
    return false
  }
  const errorWithCode = error as Record<string, unknown>
  return typeof errorWithCode.code === 'string'
}

/**
 * Type guard to check if error is a validation error with optional field property.
 */
function isValidationErrorLike(error: unknown): error is ValidationErrorLike {
  if (!isDomainErrorLike(error)) {
    return false
  }
  // field is optional, so we only need to check type if it exists
  if ('field' in error) {
    const errorWithField = error as Record<string, unknown>
    return errorWithField.field === undefined || typeof errorWithField.field === 'string'
  }
  return true
}

/**
 * Safely extracts the field property from a validation error.
 */
function getValidationField(error: unknown): string | undefined {
  if (!isValidationErrorLike(error)) {
    return undefined
  }
  return error.field
}

function hasErrorCode(error: unknown, code: string): boolean {
  if (isDomainErrorLike(error)) {
    return error.code === code
  }
  return false
}

export const errorPlugin = new Elysia({ name: 'error-plugin' }).onError(
  { as: 'global' },
  // biome-ignore lint/suspicious/noExplicitAny: log may or may not be in context depending on plugin order
  ({ error, set, ...ctx }: any) => {
    const log = ctx.log
    if (log) {
      log.error({ err: error }, 'Request error')
    }

    if (error instanceof FileValidationError) {
      set.status = 400
      return {
        success: false,
        error: error.message,
        code: 'FILE_VALIDATION_ERROR',
      }
    }

    if (error instanceof ZodError) {
      set.status = 422
      return {
        success: false,
        error: 'Validation Error',
        details: error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      }
    }

    // Elysia built-in schema validation errors (TypeBox) - return 422 to match FastAPI convention
    if (error instanceof ElysiaValidationError) {
      set.status = 422
      return {
        success: false,
        error: 'Validation Error',
        details: error.all.map((issue) => ({
          field: issue.path ?? '',
          message: issue.summary ?? issue.message,
        })),
      }
    }

    // Use duck typing for domain errors to handle module boundary issues
    if (isDomainErrorLike(error)) {
      const errorResponse = {
        success: false as const,
        error: error.message,
        code: error.code,
      }

      if (hasErrorCode(error, 'NOT_FOUND')) {
        set.status = 404
        return errorResponse
      }

      if (hasErrorCode(error, 'VALIDATION_ERROR')) {
        set.status = 400
        return {
          ...errorResponse,
          field: getValidationField(error),
        }
      }

      if (hasErrorCode(error, 'UNAUTHORIZED')) {
        set.status = 401
        return errorResponse
      }

      if (hasErrorCode(error, 'FORBIDDEN')) {
        set.status = 403
        return errorResponse
      }

      if (hasErrorCode(error, 'CONFLICT')) {
        set.status = 409
        return errorResponse
      }

      // Generic domain error
      set.status = 400
      return errorResponse
    }

    // Fallback - also check instanceof as backup
    if (error instanceof NotFoundError) {
      set.status = 404
      return {
        success: false,
        error: error.message,
        code: error.code,
      }
    }

    if (error instanceof ValidationError) {
      set.status = 400
      return {
        success: false,
        error: error.message,
        code: error.code,
        field: error.field,
      }
    }

    if (error instanceof UnauthorizedError) {
      set.status = 401
      return {
        success: false,
        error: error.message,
        code: error.code,
      }
    }

    if (error instanceof ForbiddenError) {
      set.status = 403
      return {
        success: false,
        error: error.message,
        code: error.code,
      }
    }

    if (error instanceof ConflictError) {
      set.status = 409
      return {
        success: false,
        error: error.message,
        code: error.code,
      }
    }

    if (error instanceof DomainError) {
      set.status = 400
      return {
        success: false,
        error: error.message,
        code: error.code,
      }
    }

    set.status = 500
    return {
      success: false,
      error: 'Internal Server Error',
    }
  }
)
