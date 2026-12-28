import { transactionRoutes } from './routes/transactions.js';
import { mailRoutes } from './routes/mail.js';
import { businessRoutes } from './routes/business.js';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import type { Config } from './config.js';
import type { Db } from './db.js';
import { forbidden, HttpError } from './lib/errors.js';
import { appsRoutes } from './routes/apps.js';
import { chatRoutes } from './routes/chat.js';
import { authRoutes } from './routes/auth.js';
import { departmentsRoutes } from './routes/departments.js';
import { recordsRoutes } from './routes/records.js';
import { relationsRoutes } from './routes/relations.js';
import { usersRoutes } from './routes/users.js';

export type AuthUser = { id: string; name: string; access: string };

declare module 'fastify' {
  interface FastifyInstance {
    db: Db;
    config: Config;
    /** fetch dùng để gọi Rocket.Chat (thay được khi test). */
    fetchFn: typeof fetch;
  }
  interface FastifyRequest {
    authUser: AuthUser;
  }
}

/** Bắt buộc đăng nhập; kiểm tra lại người dùng còn hoạt động ở mỗi request (khóa tài khoản có hiệu lực ngay). */
export async function authenticate(req: FastifyRequest, _reply: FastifyReply) {
  try {
    await req.jwtVerify();
  } catch {
    throw new HttpError(401, 'Chưa đăng nhập hoặc phiên đã hết hạn.', 'unauthorized');
  }
  const sub = (req.user as { sub: string }).sub;
  const r = await req.server.db.query<AuthUser & { active: boolean }>('select id, name, access, active from users where id = $1', [sub]);
  const u = r.rows[0];
  if (!u || !u.active) throw new HttpError(401, 'Tài khoản không còn hoạt động.', 'unauthorized');
  req.authUser = { id: u.id, name: u.name, access: u.access };
}

export async function requireAdmin(req: FastifyRequest, reply: FastifyReply) {
  await authenticate(req, reply);
  if (req.authUser.access !== 'Quản trị viên') throw forbidden('Chỉ quản trị viên được thực hiện thao tác này.');
}

/** Ghi dữ liệu: chỉ các vai trò được cấp quyền, loại "Chỉ xem". */
export async function requireWrite(req: FastifyRequest, reply: FastifyReply) {
  await authenticate(req, reply);
  if (!['Quản trị viên', 'Quản lý', 'Nhân viên'].includes(req.authUser.access)) throw forbidden('Tài khoản chỉ có quyền xem.');
}

export async function buildApp(db: Db, config: Config, opts: { logger?: boolean; fetchFn?: typeof fetch } = {}): Promise<FastifyInstance> {
  const app = Fastify({ logger: opts.logger ?? false, bodyLimit: 1_000_000 });
  app.decorate('db', db);
  app.decorate('config', config);
  app.decorate('fetchFn', opts.fetchFn ?? fetch);
  app.decorateRequest('authUser', undefined as unknown as AuthUser);

  await app.register(cors, { origin: config.corsOrigins });
  await app.register(jwt, { secret: config.jwtSecret, sign: { expiresIn: config.accessTtl } });
  await app.register(rateLimit, { global: false });

  app.setErrorHandler((err, req, reply) => {
    const constraint = (err as { constraint?: string }).constraint ?? '';
    const conflicts: Record<string,string> = {
      locked_contract: 'Không thể đổi số, ngày ký hoặc vốn ban đầu khi đã có giao dịch.',
      interest_period: 'Kỳ lãi đã có giao dịch đang xử lý hoặc đã đối soát.',
      transaction_reversal: 'Chứng từ này đã có yêu cầu đảo.',
      contract_transactions_bank_ref_key: 'Mã ngân hàng đã được đối soát.',
      contract_transactions_request_id_key: 'Yêu cầu đã được ghi nhận. Hãy tải lại lịch sử.',
    };
    if (Object.hasOwn(conflicts, constraint)) return reply.status(409).send({error:'conflict', message: conflicts[constraint]});
    if (constraint.startsWith('contract_transactions_') || constraint.startsWith('transaction_feed_')) return reply.status(409).send({error:'conflict',message:'Dữ liệu đã gắn với giao dịch hoặc không hợp lệ.'});
    if (err instanceof HttpError) return reply.status(err.status).send({ error: err.code, message: err.message });
    if (err instanceof ZodError) {
      return reply.status(400).send({ error: 'bad_request', message: 'Dữ liệu không hợp lệ.', issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
    }
    const status = (err as { statusCode?: number }).statusCode;
    if (status && status < 500) return reply.status(status).send({ error: 'bad_request', message: (err as Error).message });
    req.log.error(err);
    return reply.status(500).send({ error: 'internal', message: 'Lỗi hệ thống.' });
  });

  app.get('/health', async () => {
    await db.query('select 1');
    return { ok: true };
  });

  await app.register(async (api) => {
    await api.register(authRoutes);
    await api.register(usersRoutes);
    await api.register(departmentsRoutes);
    await api.register(appsRoutes);
    await api.register(relationsRoutes);
    await api.register(recordsRoutes);
    await api.register(businessRoutes);
    await api.register(mailRoutes);
    await api.register(transactionRoutes);
    await api.register(chatRoutes);
  }, { prefix: '/api/v1' });

  return app;
}
