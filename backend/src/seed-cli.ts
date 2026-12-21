import { pgDb } from './db.js';
import { seed } from './seed.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Thiếu DATABASE_URL.');
const db = pgDb(url);
await seed(db, process.env);
await db.close();
console.log('Seed xong.');
