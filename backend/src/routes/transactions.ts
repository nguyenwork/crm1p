import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authenticate, requireAdmin, requireWrite, type AuthUser } from '../build.js';
import type { Db } from '../db.js';
import { badRequest, notFound, conflict, forbidden } from '../lib/errors.js';
import { recordScope } from '../lib/recordAccess.js';
import { audit } from '../lib/meta.js';

const money = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).default(0);
const create = z.object({
  requestId: z.string().uuid(),
  kind: z.enum(['withdraw', 'interest', 'close', 'reverse']),
  principal: money,
  interest: money,
  tax: money,
  fee: money,
  effective: z.string().date(),
  period: z.string().trim().max(7).default(''),
  note: z.string().trim().max(500).default(''),
  reversalOf: z.string().optional(),
  draft: z.boolean().default(false),
});
const change = z.object({
  paidAt: z.string().datetime({ offset: true }).optional(),
  action: z.enum(['submit', 'cancel', 'approve', 'reject', 'uncertain', 'failed', 'settle']),
  reason: z.string().trim().max(500).default(''),
  bankRef: z.string().trim().max(100).default(''),
  evidence: z.string().trim().max(300).default(''),
});
const grant = z.object({
  userId: z.string().min(1),
  role: z.enum(['read', 'maker', 'approver', 'accountant', 'none']),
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
    const admin = user.access === 'Quản trị viên',
      writable = user.access !== 'Chỉ xem';
    return {
      ...r,
      amount: Number.isSafeInteger(Number(r.amount)) ? Number(r.amount) : 0,
      make: admin || (writable && (!r.role || r.role === 'maker')),
      approve: admin || (user.access === 'Quản lý' && (!r.role || r.role === 'approver')),
      settle: writable && r.role === 'accountant',
    };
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
  return (
    await db.query(
      `select t.*,t.effective::text as day,m.name as creator,a.name as reviewer,k.name as cashier
 from contract_transactions t join users m on m.id=t.maker left join users a on a.id=t.approver left join users k on k.id=t.accountant
 where t.contract_id=any($1::text[]) order by t.effective desc,t.created_at desc`,
      [ids],
    )
  ).rows.map((t) => ({ ...t, principal: +t.principal, interest: +t.interest, tax: +t.tax, fee: +t.fee }));
}
function balance(amount: number, rows: any[]) {
  let remaining = amount,
    held = 0,
    paid = 0;
  for (const row of rows) {
    if (row.kind === 'reverse' || row.reversed) continue;
    if (row.status === 'settled') {
      remaining -= row.principal;
      paid += row.interest;
    }
    if (['submitted', 'approved', 'uncertain'].includes(row.status)) held += row.principal;
  }
  const closing = rows.find(
    (row) =>
      row.kind === 'close' && !row.reversed && ['submitted', 'approved', 'uncertain', 'settled'].includes(row.status),
  );
  return { remaining, held, paid, available: remaining - held, closing: closing?.status };
}
function check(c: any, t: any, rows: any[]) {
  if (t.kind === 'reverse') {
    if (
      rows.some(
        (r) =>
          r.kind === 'close' &&
          !r.reversed &&
          ['approved', 'submitted', 'uncertain', 'settled'].includes(r.status) &&
          r.id !== t.reversal_of,
      )
    )
      throw conflict('Cần xử lý tất toán trước khi đảo giao dịch cũ.');
    return;
  }
  if (
    rows.some((r) => r.kind === 'reverse' && ['approved', 'submitted', 'uncertain'].includes(r.status)) &&
    t.kind === 'close'
  )
    throw conflict('Còn giao dịch đảo chưa xử lý.');
  const active = rows.filter(
    (r) => !r.reversed && r.kind !== 'reverse' && ['approved', 'submitted', 'uncertain', 'settled'].includes(r.status),
  );
  if (active.some((r) => r.kind === 'close')) throw conflict('Hợp đồng đang hoặc đã tất toán.');
  if (t.kind === 'close' && active.some((r) => r.status !== 'settled')) throw conflict('Còn yêu cầu chưa xử lý.');
  if (!['Đang hiệu lực', 'Đáo hạn'].includes(c.status) || c.amount <= 0)
    throw conflict('Hợp đồng chưa đủ điều kiện giao dịch.');
  if (c.signed && t.effective < c.signed) throw badRequest('Ngày hiệu lực trước ngày ký.');
  const b = balance(c.amount, rows);
  if (t.principal > b.available || (t.kind === 'close' && (b.held || t.principal !== b.remaining)))
    throw conflict('Kiểm tra dư gốc và số tiền đang giữ.');
  if (t.interest && !/^\d{4}-(0[1-9]|1[0-2])$/.test(t.period)) throw badRequest('Nhập kỳ lãi YYYY-MM.');
  if (
    t.tax > t.interest ||
    !Number.isSafeInteger(t.principal + t.interest) ||
    t.principal + t.interest <= t.tax + t.fee
  )
    throw badRequest('Kiểm tra số tiền, thuế và phí.');
  if (
    (t.kind === 'withdraw' && t.interest) ||
    (t.kind === 'interest' && t.principal) ||
    (t.kind === 'close' && !t.principal)
  )
    throw badRequest('Số tiền không đúng loại giao dịch.');
}
type Params = { id: string; tid: string };
export async function transactionRoutes(app: FastifyInstance) {
  app.get('/transactions', { preHandler: authenticate }, async (req) => {
    const q = z
      .object({ contractId: z.string().min(1).optional(), customerId: z.string().min(1).optional() })
      .parse(req.query);
    const cs = await contracts(app.db, req.authUser, q.contractId, q.customerId);
    const ids = cs.map((c) => c.id);
    const rows = await history(app.db, ids);
    const byContract = new Map<string, typeof rows>();
    for (const row of rows) {
      const group = byContract.get(row.contract_id) ?? [];
      group.push(row);
      byContract.set(row.contract_id, group);
    }
    const roles =
      req.authUser.access === 'Quản trị viên'
        ? (await app.db.query('select * from contract_roles where contract_id=any($1::text[])', [ids])).rows
        : [];
    return {
      contracts: cs.map(({ customer_id, relation_id, ...c }) => ({
        ...c,
        ...balance(c.amount, byContract.get(c.id) ?? []),
      })),
      items: rows.map(({ customer_id, relation_id, request_id, ...r }) => r),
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
        if (
          !u ||
          (b.role === 'approver' && !['Quản lý', 'Quản trị viên'].includes(u.access)) ||
          (b.role !== 'read' && u.access === 'Chỉ xem')
        )
          throw badRequest('Vai trò không phù hợp với tài khoản.');
        await db.query('insert into contract_roles values($1,$2,$3)', [id, b.userId, b.role]);
      }
      await audit(db, req.authUser.id, 'update', 'contract_roles', id, b);
    });
    return { ok: true };
  });
  app.post<{ Params: Params }>('/transactions/:id', { preHandler: requireWrite }, async (req, reply) => {
    const b = create.parse(req.body),
      user = req.authUser;
    const result = await app.db.tx(async (db) => {
      const c = await lock(db, user, req.params.id);
      if (!c.make) throw forbidden();
      const rows = await history(db, [c.id]);
      let t = b;
      if (b.kind === 'reverse') {
        if (
          rows.some(
            (r) =>
              r.kind === 'close' &&
              !r.reversed &&
              ['approved', 'submitted', 'uncertain', 'settled'].includes(r.status) &&
              r.id !== b.reversalOf,
          )
        )
          throw conflict('Cần xử lý tất toán trước khi đảo giao dịch cũ.');
        const original = rows.find((r) => r.id === b.reversalOf);
        if (
          !original ||
          original.status !== 'settled' ||
          original.reversed ||
          original.kind === 'reverse' ||
          !b.note ||
          b.effective < original.day
        )
          throw conflict('Kiểm tra chứng từ gốc, ngày và lý do đảo.');
        const { principal, interest, tax, fee, period } = original;
        t = { ...b, principal, interest, tax, fee, period };
      } else check(c, t, rows);
      const r = await db.query(
        `insert into contract_transactions(request_id,contract_id,customer_id,relation_id,kind,principal,interest,tax,fee,period,effective,note,status,maker,reversal_of)
 values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning id`,
        [
          t.requestId,
          c.id,
          c.customer_id,
          c.relation_id,
          t.kind,
          t.principal,
          t.interest,
          t.tax,
          t.fee,
          t.period,
          t.effective,
          t.note,
          t.draft ? 'draft' : 'submitted',
          user.id,
          t.kind === 'reverse' ? t.reversalOf : null,
        ],
      );
      await audit(db, user.id, 'create', 'contract_transaction', r.rows[0].id, { contract: c.id });
      return r.rows[0];
    });
    return reply.code(201).send(result);
  });
  app.post<{ Params: Params }>('/transactions/:id/:tid', { preHandler: requireWrite }, async (req) => {
    const b = change.parse(req.body),
      user = req.authUser,
      uid = user.id;
    await app.db.tx(async (db) => {
      const c = await lock(db, user, req.params.id);
      const rows = await history(db, [c.id]);
      const t = rows.find((r) => r.id === req.params.tid);
      if (!t) throw notFound();
      const own = t.maker === uid;
      const allowed = {
        submit: own && c.make && t.status === 'draft',
        cancel:
          (own && c.make && ['draft', 'submitted'].includes(t.status)) ||
          (c.approve && t.status === 'approved' && !own),
        approve: c.approve && !own && t.status === 'submitted',
        reject: c.approve && !own && t.status === 'submitted',
        uncertain: c.settle && !own && uid !== t.approver && t.status === 'approved',
        failed: c.settle && !own && uid !== t.approver && t.status === 'uncertain',
        settle: c.settle && !own && uid !== t.approver && ['approved', 'uncertain'].includes(t.status),
      };
      if (!allowed[b.action]) throw forbidden('Không đủ quyền hoặc trạng thái đã thay đổi.');
      if (['cancel', 'reject', 'uncertain', 'failed'].includes(b.action) && !b.reason)
        throw badRequest('Vui lòng nhập lý do.');
      const status = {
        submit: 'submitted',
        approve: 'approved',
        reject: 'rejected',
        cancel: 'cancelled',
        uncertain: 'uncertain',
        failed: 'cancelled',
        settle: 'settled',
      }[b.action];
      if (['submit', 'approve', 'settle'].includes(b.action))
        check(
          c,
          { ...t, effective: t.day },
          rows.filter((r) => r.id !== t.id),
        );
      if (b.action === 'failed') {
        if (!b.evidence) throw badRequest('Cần chứng từ xác nhận chưa chi.');
        await db.query('update contract_transactions set evidence=$2,accountant=$3 where id=$1', [
          t.id,
          b.evidence,
          uid,
        ]);
      }
      if (b.action === 'settle') {
        if (!b.bankRef || !b.evidence || !b.paidAt)
          throw badRequest('Cần mã ngân hàng, chứng từ và thời điểm thực hiện.');
        const paid = Date.parse(b.paidAt);
        if (
          !Number.isFinite(paid) ||
          paid > Date.now() ||
          new Date(paid + 7 * 3600000).toISOString().slice(0, 10) < t.day
        )
          throw badRequest('Thời điểm thực hiện phải từ ngày hiệu lực đến hiện tại.');
        if (t.reversal_of && paid < Date.parse(rows.find((r) => r.id === t.reversal_of)!.paid_at))
          throw badRequest('Thời điểm hoàn tiền phải sau giao dịch gốc.');
        if (t.reversal_of)
          await db.query('update contract_transactions set reversed=true where id=$1', [t.reversal_of]);
        await db.query(
          'update contract_transactions set bank_ref=$2,evidence=$3,accountant=$4,paid_at=$5,settled_at=now() where id=$1',
          [t.id, b.bankRef.toUpperCase(), b.evidence, uid, b.paidAt],
        );
      }
      if (b.action === 'approve')
        await db.query('update contract_transactions set approver=$2,approved_at=now() where id=$1', [t.id, uid]);
      await db.query("update contract_transactions set status=$2,reason=coalesce(nullif($3,''),reason) where id=$1", [
        t.id,
        status,
        b.reason,
      ]);
      await audit(db, uid, 'update', 'contract_transaction', t.id, { action: b.action, reason: b.reason });
    });
    return { ok: true };
  });
}
