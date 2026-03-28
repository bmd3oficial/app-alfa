import type { User } from '@/enterprise/users/domain/user.repository'

let userCounter = 0

/**
 * Creates a mock User object for testing.
 * Each call generates a unique user with incrementing IDs.
 */
export function createUser(overrides: Partial<User> = {}): User {
  userCounter++
  const now = new Date()

  return {
    id: overrides.id ?? `user-${userCounter}-${crypto.randomUUID().slice(0, 8)}`,
    name: overrides.name ?? `Test User ${userCounter}`,
    email: overrides.email ?? `user${userCounter}@test.com`,
    emailVerified: overrides.emailVerified ?? false,
    image: overrides.image ?? null,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  }
}

/**
 * Creates multiple mock Users for testing list operations.
 */
export function createUsers(count: number, overrides: Partial<User> = {}): User[] {
  return Array.from({ length: count }, () => createUser(overrides))
}

/**
 * Resets the user counter. Useful for test isolation.
 */
export function resetUserFactory(): void {
  userCounter = 0
}

/**
 * Creates a user with verified email.
 */
export function createVerifiedUser(overrides: Partial<User> = {}): User {
  return createUser({
    emailVerified: true,
    ...overrides,
  })
}

/**
 * Creates a user with a profile image.
 */
export function createUserWithImage(overrides: Partial<User> = {}): User {
  return createUser({
    image: `https://example.com/avatar/${userCounter}.jpg`,
    ...overrides,
  })
}
