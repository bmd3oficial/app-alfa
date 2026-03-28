/**
 * Generates a secure random password hash for driver creation.
 * Drivers created via CRUD will need to reset their password via admin.
 */
export async function generateSecureRandomPassword(): Promise<string> {
  const randomBytes = crypto.getRandomValues(new Uint8Array(32))
  const randomString = Buffer.from(randomBytes).toString('base64')
  return Bun.password.hash(randomString)
}
