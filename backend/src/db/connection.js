import fs from 'fs';
import path from 'path';
import knex from 'knex';
import { getConfig } from '../config/env.js';

/**
 * Creates a Knex database adapter for SQLite (local/test) or PostgreSQL (Docker/prod).
 * Enables SQLite foreign-key enforcement on every connection.
 */
export function createDb(overrides = {}) {
  const cfg = { ...getConfig(), ...overrides };
  const usePg = cfg.dbClient === 'pg' || Boolean(cfg.databaseUrl && cfg.databaseUrl.startsWith('postgres'));

  if (usePg) {
    return knex({
      client: 'pg',
      connection: cfg.databaseUrl,
      pool: { min: 1, max: 10 },
    });
  }

  const filename = overrides.sqliteFilename || cfg.sqliteFilename;
  if (filename !== ':memory:') {
    fs.mkdirSync(path.dirname(filename), { recursive: true });
  }

  return knex({
    client: 'sqlite3',
    connection: { filename },
    useNullAsDefault: true,
    pool: {
      afterCreate: (conn, done) => {
        conn.run('PRAGMA foreign_keys = ON;', done);
      },
    },
  });
}
