/**
 * Unwraps the { success, data } response envelope from the new Bun/ElysiaJS backend.
 * Falls back to raw response data for legacy endpoints that don't use the envelope.
 */
export function unwrapResponse<T>(responseData: unknown): T {
  if (
    responseData &&
    typeof responseData === 'object' &&
    'success' in responseData &&
    'data' in responseData
  ) {
    return (responseData as { success: boolean; data: T }).data
  }
  return responseData as T
}
