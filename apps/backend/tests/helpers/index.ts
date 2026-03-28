/**
 * Test Helpers Index
 *
 * Centralized exports for all test helpers.
 */

// Auth helpers
export {
  type AuthenticatedTestUser,
  assignPermissionGroupToUser,
  createAuthenticatedTestUser,
  createPermissionGroupInDb,
  createPermissionsInDb,
  createTestSessionInDb,
  createTestUserInDb,
  createTestUserWithPermissions,
  generateTestUserData,
  getAuthHeaders,
  loginTestUser,
  registerTestUser,
  resetTestUserCounter,
  TEST_PERMISSIONS,
  type TestPermission,
  type TestPermissionGroup,
  type TestUser,
} from './auth.helper'
// Fixtures
export { createFixtures, resetFixtureCounter } from './fixtures'
// App helpers
export {
  type ApiResponse,
  createTestApp,
  createTestFile,
  type ErrorResponse,
  getJsonResponse,
  type SuccessResponse,
  testDelete,
  testGet,
  testPatch,
  testPost,
  testPostFormData,
  testPut,
  testRequest,
} from './test-app'
// Database helpers
export {
  CLEAN_TIMEOUT,
  cleanSpecificTables,
  cleanTables,
  executeRawSql,
  getTestDb,
  schema,
  setupTestDb,
  type TestDatabase,
  teardownTestDb,
} from './test-db'
