import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authenticate, requireAdmin, requireWrite, type AuthUser } from '../build.js';
import type { Db } from '../db.js';
import { badRequest, conflict, notFound } from '../lib/errors.js';
import { checkAssignment, recordScope } from '../lib/recordAccess.js';
import { audit } from '../lib/meta.js';
import { setLinks } from './records.js';

const kind = z.enum(['customers', 'cases', 'tasks', 'calls']);
const text = z.string().trim().max(10000);
const required = text.min(1);
const priority = z.enum(['High', 'Normal', 'Low']);
const assignment = { assignee: required.optional(), department: text.optional() };
const schemas = {
  customers: z.object({
    name: required,
    type: z.enum(['Cá nhân', 'Doanh nghiệp']),
    phone: required,
    email: text.default(''),
    cif: z.string().regex(/^\d{9}$/),
    birthDate: text.nullable().default(null),
    region: text.default(''),
    permanentAddress: text.default(''),
    contactAddress: text.default(''),
    documentType: text.nullable().optional(),
    documentNumber: text.optional(),
    documentIssuingPlace: text.optional(),
    documentIssueDate: text.optional(),
    documentExpiryDate: text.optional(),
    ...assignment,
  }),
  cases: z.object({
    title: required,
    customerId: required,
    status: z.enum(['New', 'Assigned', 'In Progress', 'On Hold', 'Waiting with customer', 'Closed', 'Cancelled']).default('New'),
    source: text.optional(),
    kind: text.optional(),
    priority: priority.default('Normal'),
    product: text.optional(),
    contactReason: text.optional(),
    resolution: text.default(''),
    notes: text.default(''),
    attachmentName: text.nullable().default(null),
    ...assignment,
  }),
  tasks: z.object({
    title: required,
    caseNum: required,
    prio: priority,
    due: required,
    description: text.default(''),
    status: z.enum(['Not Started', 'Started', 'Completed', 'Deferred', 'Canceled']).default('Not Started'),
    ...assignment,
  }),
  calls: z.object({
    phone: required,
    callee: text,
    parentCaseNum: text.default(''),
    duration: text.default('Đang gọi'),
    status: text.default('Đang gọi'),
  }),
};

async function read(tx: Db, user: AuthUser, app: string, id: string) {
  const params = [app, id];
  const row = (
    await tx.query(`select data from records where app_id=$1 and id=$2 and ${recordScope(user, params)} for update`, params)
  ).rows[0];
  if (!row) throw notFound();
  return row.data;
}

// Các app hệ thống dùng chung records và phạm vi truy cập với app tùy chỉnh.
export async function businessRoutes(app: FastifyInstance) {
  app.get('/business', { preHandler: authenticate }, async (req) => {
    const params: unknown[] = [kind.options];
    const result = await app.db.query(
      `select id, app_id, data, created_at, created_by from records
      where app_id = any($1::text[]) and ${recordScope(req.authUser, params)} order by created_at desc`,
      params,
    );
    const args: unknown[] = [];
    const comments = await app.db.query(
      `select c.record_id,c.app_id,c.user_id,c.created_at,c.text
      from comments c join records on records.id=c.record_id and records.app_id=c.app_id
      join apps a on a.id=c.app_id where (a.comments or a.id='customers') and ${recordScope(req.authUser, args)}
      order by c.created_at desc`,
      args,
    );
    const scope: unknown[] = [];
    const emails = await app.db.query(`select e.id,e.case_id as "parentCaseNum",e.parent_id as "parentId",
      e.thread_id as "threadId",e.sender as "from",e.recipient as "to",e.cc,e.subject,e.body,e.delivery,
      to_char(e.created_at at time zone 'Asia/Ho_Chi_Minh','HH24:MI · DD/MM/YYYY') as "sentAt"
      from case_emails e join records on records.id=e.case_id
      where e.deleted_at is null and records.app_id='cases' and ${recordScope(req.authUser,scope)}
      order by e.created_at desc`,scope);
    return { items: result.rows, comments: comments.rows, emails: emails.rows, smtpEnabled:!!app.config.smtp };
  });

  app.route<{ Params: { app: string; id?: string } }>({
    method: ['POST', 'PATCH'],
    url: '/business/:app/:id?',
    preHandler: requireWrite,
    handler: async (req, reply) => {
      const key = kind.parse(req.params.app);
      const { id } = req.params;
      if (!!id !== (req.method === 'PATCH')) throw badRequest('Sai đường dẫn.');
      const user = req.authUser;
      const input = z.record(z.string(), z.unknown()).parse(req.body);
      try {
        const saved = await app.db.tx(async (tx) => {
          const before = id ? await read(tx, user, key, id) : undefined;
          const data: Record<string, unknown> = schemas[key].parse({ ...before, ...input });
          if (key === 'tasks' && data.caseNum !== before?.caseNum) {
            const parent = await read(tx, user, 'cases', String(data.caseNum));
            if (!id) data.department = parent.department;
          }
          if (key === 'cases' && data.customerId !== before?.customerId)
            await read(tx, user, 'customers', String(data.customerId));
          if (key === 'calls' && data.parentCaseNum && data.parentCaseNum !== before?.parentCaseNum)
            await read(tx, user, 'cases', String(data.parentCaseNum));
          if (data.department && !(await tx.query('select 1 from departments where id=$1', [data.department])).rows.length)
            throw badRequest('Bộ phận không tồn tại.');
          if (data.assignee && !(await tx.query('select 1 from users where id=$1 and active', [data.assignee])).rows.length)
            throw badRequest('Người xử lý không hợp lệ.');
          await checkAssignment(tx, user, data, before);
          const result = id
            ? await tx.query('update records set data=$1, updated_at=now(), updated_by=$2 where id=$3 returning id', [
                JSON.stringify(data),
                user.id,
                id,
              ])
            : await tx.query(
                `insert into records(id,app_id,data,created_by,updated_by)
              values(case when $1::text='cases' then nextval('case_number')::text else new_id() end,$1,$2,$3,$3) returning id`,
                [key, JSON.stringify(data), user.id],
              );
          const recordId = result.rows[0].id;
          if (!id && key === 'cases' && input.chatId) {
            const chatId = required.parse(input.chatId);
            await read(tx, user, 'chats', chatId);
            const rel = (await tx.query("select id from relations where app_a='chats' and app_b='cases' and name_a='cases'"))
              .rows[0];
            const customers = (
              await tx.query("select id from relations where app_a='customers' and app_b='chats' and name_a='chats'")
            ).rows[0];
            if (!rel || !customers) throw badRequest('Thiếu quan hệ Chat.');
            const old = (await tx.query('select a_id from record_links where relation_id=$1 and b_id=$2', [customers.id, chatId]))
              .rows[0];
            if (old && old.a_id !== data.customerId) throw conflict('Chat đã liên kết khách hàng khác. Hãy kiểm tra lại.');
            if (!old) await setLinks(tx, customers.id, 'b', chatId, [String(data.customerId)], user);
            await setLinks(tx, rel.id, 'b', recordId, [chatId], user);
          }
          if (!id && key === 'calls' && input.customerId) {
            const rel = (await tx.query("select id from relations where app_a='customers' and app_b='calls' and name_a='calls'"))
              .rows[0];
            if (!rel) throw badRequest('Chưa cấu hình quan hệ cuộc gọi.');
            await setLinks(tx, rel.id, 'b', recordId, [required.parse(input.customerId)], user);
          }
          await audit(tx, user.id, id ? 'update' : 'create', 'record:' + key, recordId, { fields: Object.keys(input) });
          return { id: recordId };
        });
        return reply.code(id ? 200 : 201).send(saved);
      } catch (err) {
        if ((err as { code?: string }).code === '23505') throw conflict('Mã bản ghi hoặc CIF đã tồn tại.');
        throw err;
      }
    },
  });

  app.delete<{ Params: { app: string; id: string } }>('/business/:app/:id', { preHandler: requireAdmin }, async (req, reply) => {
    const key = kind.parse(req.params.app);
    const { id } = req.params;
    await app.db.tx(async (tx) => {
      await read(tx, req.authUser, key, id);
      const deps = await tx.query(
        `select 1 from records where
        (app_id='cases' and data->>'customerId'=$1) or (app_id='tasks' and data->>'caseNum'=$1)
        or (app_id='calls' and data->>'parentCaseNum'=$1) limit 1`,
        [id],
      );
      if (deps.rows.length) throw conflict('Còn bản ghi phụ thuộc.');
      await tx.query('delete from record_links where a_id=$1 or b_id=$1', [id]);
      await tx.query('delete from records where id=$1', [id]);
      await audit(tx, req.authUser.id, 'delete', 'record:' + key, id);
    });
    return reply.code(204).send();
  });
}
