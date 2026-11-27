import { createDb } from './connection.js';
import { runMigrations } from './migrations.js';
import { runSeeds } from './seeds.js';

const command = process.argv[2];
const db = createDb();

try {
  if (command === 'migrate') {
    await runMigrations(db);
    console.log('Database migrations completed.');
  } else if (command === 'seed') {
    await runMigrations(db);
    await runSeeds(db);
    console.log('Database seeds completed.');
  } else {
    console.error('Usage: node src/db/cli.js <migrate|seed>');
    process.exitCode = 1;
  }
} finally {
  await db.destroy();
}
