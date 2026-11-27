import { getConfig } from './config/env.js';
import { logger } from './config/logger.js';
import { createDb } from './db/connection.js';
import { runMigrations } from './db/migrations.js';
import { runSeeds } from './db/seeds.js';
import { createApp } from './app.js';

const cfg = getConfig();
const db = createDb();

await runMigrations(db);
await runSeeds(db);

const app = createApp(db);

app.listen(cfg.port, () => {
  logger.info('server_started', {
    port: cfg.port,
    dbClient: cfg.dbClient,
    llmMode: cfg.geminiApiKey ? 'gemini' : 'mock',
  });
  console.log(`API running at http://localhost:${cfg.port}`);
  console.log(`Swagger UI at http://localhost:${cfg.port}/api-docs`);
});
