export const PASSWORD_MIN_LENGTH = 8

export const PASSWORD_COMPLEXITY_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/

export const PASSWORD_COMPLEXITY_ERROR =
  'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&)'

export const USER_NAME_MIN_LENGTH = 2
export const USER_NAME_MAX_LENGTH = 100

export const REQUIRED_STRING_MIN_LENGTH = 1

export const MIN_RETRY_DELAY_MS = 100
export const MAX_RETRY_DELAY_MS = 10_000
export const DEFAULT_MAX_RETRIES = 3
