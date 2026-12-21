import { migrate, pgDb } from './db.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Thiếu DATABASE_URL.');
const db = pgDb(url);
await migrate(db);
await db.close();
console.log('Migration xong.');
