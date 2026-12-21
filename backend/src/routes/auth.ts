import { createHash, randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authenticate } from '../build.js';
import { HttpError } from '../lib/errors.js';
import { userJson, type UserRow } from './users.js';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
let dummyHash: string | undefined;

export async function authRoutes(app: FastifyInstance) {
  const db = app.db;

  async function issue(userId: string) {
    const refreshToken = randomBytes(32).toString('base64url');
    await db.query(`insert into refresh_tokens (user_id, token_hash, expires_at) values ($1,$2, now() + ($3 || ' days')::interval)`, [userId, sha256(refreshToken), String(app.config.refreshTtlDays)]);
    return { accessToken: app.jwt.sign({ sub: userId }), refreshToken, tokenType: 'Bearer' };
  }

  async function loadUser(id: string) {
    const r = await db.query<UserRow>('select * from users where id = $1', [id]);
    const deps = await db.query<{ department_id: string }>('select department_id from user_departments where user_id = $1', [id]);
    return userJson(r.rows[0], deps.rows.map((d) => d.department_id));
  }

  app.post('/auth/login', { config: { rateLimit: { max: app.config.loginRateLimit, timeWindow: '1 minute' } } }, async (req) => {
    const body = z.object({ username: z.string().min(1).max(100), password: z.string().min(1).max(200) }).parse(req.body);
    const r = await db.query<UserRow>('select * from users where lower(username) = lower($1)', [body.username]);
    const u = r.rows[0];
    // Luôn băm/so khớp một lần để thời gian phản hồi không lộ tên đăng nhập có tồn tại hay không.
    dummyHash ??= await hash('dummy-password-for-timing');
    const ok = await verify(u?.password_hash ?? dummyHash, body.password).catch(() => false);
    if (!u || !ok || !u.active) throw new HttpError(401, 'Sai tên đăng nhập hoặc mật khẩu.', 'invalid_credentials');
    return { ...(await issue(u.id)), user: await loadUser(u.id) };
  });

  app.post('/auth/refresh', { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, async (req) => {
    const { refreshToken } = z.object({ refreshToken: z.string().min(10) }).parse(req.body);
    const r = await db.query<{ id: string; user_id: string }>(
      'select id, user_id from refresh_tokens where token_hash = $1 and not revoked and expires_at > now()', [sha256(refreshToken)]);
    const t = r.rows[0];
    if (!t) throw new HttpError(401, 'Phiên đăng nhập đã hết hạn.', 'unauthorized');
    const u = await db.query('select 1 from users where id = $1 and active', [t.user_id]);
    if (!u.rows.length) throw new HttpError(401, 'Tài khoản không còn hoạt động.', 'unauthorized');
    await db.query('update refresh_tokens set revoked = true where id = $1', [t.id]); // xoay vòng: mỗi refresh token chỉ dùng một lần
    return issue(t.user_id);
  });

  app.post('/auth/logout', async (req, reply) => {
    const { refreshToken } = z.object({ refreshToken: z.string().min(10) }).parse(req.body);
    await db.query('update refresh_tokens set revoked = true where token_hash = $1', [sha256(refreshToken)]);
    return reply.status(204).send();
  });

  app.get('/me', { preHandler: authenticate }, async (req) => loadUser(req.authUser.id));
}
