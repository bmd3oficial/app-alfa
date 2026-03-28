import { t } from 'elysia'

/**
 * Flexible body schema for file upload endpoints.
 * The frontend uses different field names depending on the module:
 * - `file`        (contracts, some modules)
 * - `files`       (clients, fleet, measurements, supply)
 * - `attachments` (measurements create/update)
 *
 * This schema accepts any of these names so every upload route is
 * compatible with the frontend without requiring changes there.
 */
export const flexibleFileBody = t.Object({
  file: t.Optional(t.File()),
  files: t.Optional(t.File()),
  attachments: t.Optional(t.File()),
  description: t.Optional(t.String()),
})

/**
 * Extracts the uploaded file from the flexible body,
 * checking each possible field name in order.
 *
 * @throws {Error} if no file was provided (should not happen if Elysia validates at least one field)
 */
export function extractFile(body: {
  file?: File
  files?: File
  attachments?: File
}): File {
  const file = body.file ?? body.files ?? body.attachments
  if (!file) {
    throw new Error('No file provided. Send as "file", "files", or "attachments" field.')
  }
  return file
}
