import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

/**
 * Centralized application configuration loaded from environment variables.
 * Never hardcode production secrets here.
 */
export function getConfig() {
  const isTest = process.env.NODE_ENV === 'test';
  return {
    port: Number(process.env.PORT || 4000),
    nodeEnv: process.env.NODE_ENV || 'development',
    isTest,
    jwtSecret: process.env.JWT_SECRET || (isTest ? 'test-only-jwt-secret' : 'dev-local-jwt-secret-change-in-prod'),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    dbClient: process.env.DB_CLIENT || 'sqlite3',
    sqliteFilename: process.env.SQLITE_FILENAME || path.resolve(__dirname, '../../data/support.db'),
    databaseUrl: process.env.DATABASE_URL || '',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-flash-lite-latest',
  };
}
