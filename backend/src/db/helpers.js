/**
 * Normalizes Knex `.insert(...).returning('id')` results across SQLite and PostgreSQL.
 */
export function extractInsertedId(inserted) {
  const first = Array.isArray(inserted) ? inserted[0] : inserted;
  return typeof first === 'object' && first !== null ? first.id : first;
}
