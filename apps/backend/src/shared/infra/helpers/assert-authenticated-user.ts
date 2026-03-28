import { UnauthorizedError } from '@/shared/errors/domain-error'

export function assertAuthenticatedUser(
  user: { id: string; name: string } | null | undefined
): asserts user is { id: string; name: string } {
  if (!user) throw new UnauthorizedError('Authentication required')
}
