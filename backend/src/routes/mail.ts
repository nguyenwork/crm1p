import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { requireAdmin, requireWrite } from '../build.js';
import { notFound, conflict, HttpError } from '../lib/errors.js';
import { recordScope } from '../lib/recordAccess.js';
import { audit } from '../lib/meta.js';

const input = z.object({
  cc: z.array(z.string().trim().email()).max(50).default([]),
  replyAll: z.boolean().default(false),
  parentId: z.string().min(1).optional(),
  to: z.string().trim().email(),
  subject: z
    .string()
    .trim()
    .min(1)
    .max(998)
    .regex(/^[^\r\n]+$/),
  body: z.string().trim().min(1).max(100000),
  deliver: z.boolean().default(false),
});

export async function mailRoutes(app: FastifyInstance) {
  app.delete<{ Params: { id: string; mailId: string } }>(
    '/cases/:id/emails/:mailId',
    { preHandler: requireAdmin },
    async (req, reply) => {
      const { id, mailId } = req.params;
      await app.db.tx(async (tx) => {
        const result = await tx.query(
          'update case_emails set deleted_at=now() where id=$1 and case_id=$2 and deleted_at is null returning id',
          [mailId, id],
        );
        if (!result.rows.length) throw notFound();
        await audit(tx, req.authUser.id, 'delete', 'case_email', mailId, { caseId: id });
      });
      return reply.code(204).send();
    },
  );

  app.post<{ Params: { id: string } }>('/cases/:id/emails', { preHandler: requireWrite }, async (req, reply) => {
    const caseId = req.params.id;
    const b = input.parse(req.body);
    const smtp = app.config.smtp;
    const sender = smtp?.from ?? 'cskh@congty.example';
    const id = randomUUID();
    const messageId = '<' + id + '@' + sender.split('@')[1] + '>';
    const mail = await app.db.tx(async (tx) => {
      const params = [caseId];
      const record = await tx.query(
        `select id from records where app_id='cases' and id=$1 and ${recordScope(req.authUser, params)} for update`,
        params,
      );
      if (!record.rows.length) throw notFound();
      const chain = b.parentId
        ? (
            await tx.query(
              `with recursive ancestors as (
        select *, 0 as depth from case_emails where case_id=$1 and id=$2 and deleted_at is null
        union all
        select e.*, a.depth+1 from case_emails e join ancestors a on a.parent_id=e.id where e.case_id=$1
      ) select * from ancestors order by depth`,
              [caseId, b.parentId],
            )
          ).rows
        : [];
      const parent = chain[0];
      if (b.parentId && !parent) throw notFound();
      if (b.deliver && (!smtp || chain.some((e) => !['received', 'sent'].includes(e.delivery))))
        throw conflict('Luồng này chỉ lưu trong CRM.');
      const to = parent
        ? ['sent', 'local', 'pending', 'failed'].includes(parent.delivery) || parent.sender === 'cskh@congty.example'
          ? parent.recipient
          : parent.sender
        : b.to;
      // Chỉ lấy CC của thư đang trả lời. Không lấy từ các thư trước trong luồng.
      const addresses: string[] = parent ? (b.replyAll ? parent.cc : []) : b.cc;
      const skip = new Set([sender, to, parent?.sender, parent?.recipient].filter(Boolean).map((v) => v.toLowerCase()));
      const cc = addresses.filter((address) => {
        const key = address.toLowerCase();
        if (skip.has(key)) return false;
        skip.add(key);
        return true;
      });
      const subject = parent ? 'Re: ' + parent.subject.replace(/^(re:\s*)+/i, '') : b.subject;
      const mode = b.deliver ? 'pending' : 'local';
      await tx.query(
        `insert into case_emails(id,case_id,parent_id,thread_id,message_id,sender,recipient,subject,body,created_by,delivery,cc)
        values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          id,
          caseId,
          b.parentId ?? null,
          parent?.thread_id ?? id,
          messageId,
          sender,
          to,
          subject,
          b.body,
          req.authUser.id,
          mode,
          cc,
        ],
      );
      await audit(tx, req.authUser.id, 'create', 'case_email', id, { caseId, parentId: b.parentId });
      return {
        from: sender,
        cc,
        to,
        subject,
        text: b.body,
        messageId,
        inReplyTo: parent?.message_id,
        references: chain.reverse().map((e) => e.message_id),
      };
    });
    if (b.deliver && smtp) {
      const transport = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.port === 465,
        requireTLS: true,
        auth: { user: smtp.user, pass: smtp.password },
        disableFileAccess: true,
        disableUrlAccess: true,
      });
      try {
        await transport.sendMail(mail);
      } catch {
        await app.db.query("update case_emails set delivery='failed' where id=$1", [id]);
        throw new HttpError(502, 'Máy chủ thư chưa xác nhận gửi. Kiểm tra trước khi thử lại.');
      }
      await app.db.query("update case_emails set delivery='sent' where id=$1", [id]);
    }
    return reply.code(201).send({ id });
  });
}
