import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authenticate, requireAdmin, type AuthUser } from '../build.js';
import type { Db } from '../db.js';
import { badRequest, notFound, conflict } from '../lib/errors.js';
import { recordScope } from '../lib/recordAccess.js';
import { audit } from '../lib/meta.js';

const grant = z.object({
  userId: z.string().min(1),
  role: z.enum(['read', 'none']),
});

async function contracts(db: Db, user: AuthUser, id?: string, customer?: string) {
  const values = [user.id];
  const scope = recordScope(user, values);
  const customerScope = recordScope(user, values).replaceAll('records.', 'c.');
  const where = [`records.app_id='hop-dong'`, `(g.role is not null or ${scope})`];
  if (id) where.push('records.id=$' + values.push(id));
  if (customer) where.push(customerScope, 'l.a_id=$' + values.push(customer));
  const rows = (
    await db.query(
      `select records.id, records.data->>'name' as name,records.data->>'contract_value' as amount,
 records.data->>'signed_date' as signed,records.data->>'status' as status,g.role,l.a_id as customer_id,l.relation_id,
 case when ${customerScope} then c.data->>'name' end as customer
 from records
 left join contract_roles g on g.contract_id=records.id and g.user_id=$1
 join relations r on r.app_a='customers' and r.app_b='hop-dong' and r.name_a='contracts' and r.name_b='customer'
 join record_links l on l.b_id=records.id and l.relation_id=r.id
 join records c on c.id=l.a_id and c.app_id='customers'
 where ${where.join(' and ')} order by records.data->>'name'`,
      values,
    )
  ).rows;
  return rows.map((r) => {
    return { ...r, amount: r.amount != null && Number.isSafeInteger(Number(r.amount)) ? Number(r.amount) : null };
  });
}
async function lock(db: Db, user: AuthUser, id: string) {
  await db.query("select id from records where id=$1 and app_id='hop-dong' for update", [id]);
  const rows = await contracts(db, user, id);
  if (!rows.length) throw notFound();
  if (rows.length !== 1) throw conflict('Hợp đồng cần đúng một khách hàng.');
  return rows[0];
}
async function history(db: Db, ids: string[]) {
  const rows = await db.query(
    `select f.source,f.external_id as id,f.contract_id,f.kind,f.status,f.occurred_at,f.source_updated_at,f.received_at,
 to_char(f.occurred_at at time zone 'Asia/Ho_Chi_Minh','YYYY-MM-DD') as day,
 f.principal,f.interest,f.tax,f.fee,f.net,f.balance,f.period,f.bank_ref,f.note
 from transaction_feed f where contract_id=any($1::text[]) order by occurred_at desc,external_id desc`,
    [ids],
  );
  return rows.rows;
}
type Params = { id: string };
export async function transactionRoutes(app: FastifyInstance) {
  app.get('/transactions', { preHandler: authenticate }, async (req) => {
    const q = z
      .object({ contractId: z.string().min(1).optional(), customerId: z.string().min(1).optional() })
      .parse(req.query);
    const cs = await contracts(app.db, req.authUser, q.contractId, q.customerId);
    const ids = cs.map((c) => c.id);
    const rows = await history(app.db, ids);
    const roles =
      req.authUser.access === 'Quản trị viên'
        ? (await app.db.query('select * from contract_roles where contract_id=any($1::text[])', [ids])).rows
        : [];
    return {
      contracts: cs.map(({ customer_id, relation_id, role, ...c }) => c),
      items: rows,
      roles,
    };
  });
  app.post<{ Params: Params }>('/transactions/:id/access', { preHandler: requireAdmin }, async (req) => {
    const b = grant.parse(req.body),
      id = req.params.id;
    await app.db.tx(async (db) => {
      await lock(db, req.authUser, id);
      await db.query('delete from contract_roles where contract_id=$1 and user_id=$2', [id, b.userId]);
      if (b.role !== 'none') {
        const u = (await db.query('select access from users where id=$1 and active', [b.userId])).rows[0];
        if (!u) throw badRequest('Tài khoản không hoạt động.');
        await db.query('insert into contract_roles values($1,$2,$3)', [id, b.userId, b.role]);
      }
      await audit(db, req.authUser.id, 'update', 'contract_roles', id, b);
    });
    return { ok: true };
  });
}
