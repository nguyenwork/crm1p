import { loadConfig } from './config.js';
import { PGlite } from '@electric-sql/pglite';
import { migrate, pgDb, pgliteDb } from './db.js';
import { buildApp } from './build.js';
import { seed, seedDemo } from './seed.js';

const config = loadConfig();
// Không có DATABASE_URL: chạy PostgreSQL nhúng (PGlite), lưu ở thư mục PGLITE_DIR (mặc định ./data).
// Chỉ để thử/phát triển trên máy cá nhân, không dùng cho triển khai thật.
const db = config.databaseUrl
  ? pgDb(config.databaseUrl)
  : pgliteDb(new PGlite(process.env.PGLITE_DIR ?? './data'));
if (!config.databaseUrl) console.log(`Dùng PostgreSQL nhúng (PGlite) tại ${process.env.PGLITE_DIR ?? './data'}`);
await migrate(db);
await seed(db, process.env);
// Dữ liệu demo: bật bằng SEED_DEMO=true; chế độ PostgreSQL nhúng mặc định bật (SEED_DEMO=false để tắt).
if ((process.env.SEED_DEMO ?? (config.databaseUrl ? 'false' : 'true')) === 'true') await seedDemo(db);
const app = await buildApp(db, config, { logger: true });
await app.listen({ port: config.port, host: '0.0.0.0' });
for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, async () => { await app.close(); await db.close(); process.exit(0); });
}
