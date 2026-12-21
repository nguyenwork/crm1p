import { loadConfig } from './config.js';
import { migrate, pgDb } from './db.js';
import { buildApp } from './build.js';
import { seed } from './seed.js';

const config = loadConfig();
if (!config.databaseUrl) throw new Error('Thiếu DATABASE_URL.');
const db = pgDb(config.databaseUrl);
await migrate(db);
await seed(db, process.env);
const app = await buildApp(db, config, { logger: true });
await app.listen({ port: config.port, host: '0.0.0.0' });
for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, async () => { await app.close(); await db.close(); process.exit(0); });
}
