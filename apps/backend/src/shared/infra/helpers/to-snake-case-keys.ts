/**
 * Recursively converts all keys in an object from camelCase to snake_case.
 * Handles nested objects and arrays. Leaves Date instances unchanged.
 */
export function toSnakeCaseKeys<T = Record<string, unknown>>(obj: unknown): T {
  if (obj === null || obj === undefined) return obj as T
  if (obj instanceof Date) return obj as T
  if (Array.isArray(obj)) {
    return obj.map((item) => toSnakeCaseKeys(item)) as T
  }
  if (typeof obj === 'object') {
    const result: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      const snakeKey = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
      result[snakeKey] = toSnakeCaseKeys(value)
    }
    return result as T
  }
  return obj as T
}
