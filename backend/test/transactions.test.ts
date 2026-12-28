import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { it, expect } from 'vitest';
import { migrate, pgliteDb } from '../src/db.js';
import { seed, seedDemo } from '../src/seed.js';
import { buildApp } from '../src/build.js';
import { loadConfig } from '../src/config.js';

it('phạm vi, giữ gốc, tách quyền, chống chi trùng và đảo giao dịch', async () => {
  const db = pgliteDb(new PGlite());
  await migrate(db);
  await seed(db, { ADMIN_USERNAME: 'admin', ADMIN_PASSWORD: 'Admin#12345' });
  await seedDemo(db);
  await seedDemo(db);
  const app = await buildApp(db, loadConfig({ JWT_SECRET: 'x'.repeat(40) }));
  const tokens: Record<string, string> = {};
  for (const username of ['admin', 'hapt', 'hunglv', 'hongpt', 'tuanvm', 'lanht']) {
    const r = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { username, password: username === 'admin' ? 'Admin#12345' : 'Demo#12345' },
    });
    expect(r.statusCode).toBe(200);
    tokens[username] = r.json().accessToken;
  }
  const call = async (u: string, path = '', payload?: object, code = 200) => {
    const r = await app.inject({
      method: payload ? 'POST' : 'GET',
      url: '/api/v1/transactions' + path,
      payload,
      headers: { authorization: 'Bearer ' + tokens[u] },
    });
    expect(r.statusCode, r.body.slice(0, 150)).toBe(code);
    return r.json();
  };
  expect((await call('admin')).contracts.length).toBe(20);
  expect((await call('lanht')).items).toHaveLength(0);
  const view = await call('hapt');
  expect(view.contracts).toHaveLength(1);
  expect(view.items).toHaveLength(5);
  const c = view.contracts[0],
    p = '/' + c.id;
  expect(c).toMatchObject({ remaining: 1000000000, available: 900000000, held: 100000000, paid: 15000000 });
  const b = { kind: 'withdraw', principal: 600000000, effective: '2025-05-11', requestId: randomUUID() };
  await call('lanht', p, b, 404);
  await call('tuanvm', p, b, 403);
  await call('hongpt', p, b, 403);
  await call('hapt', p, { ...b, principal: 900000001 }, 409);
  await call('hapt', p, { ...b, kind: 'interest', period: '2025-02', principal: 0, interest: 1 }, 409);
  const created = await call('hapt', p, b, 201);
  const url = p + '/' + created.id;
  await call('hapt', p, { ...b, principal: 5 }, 409);
  await call('hapt', p, { ...b, requestId: randomUUID() }, 409);
  await call('hapt', url, { action: 'approve' }, 403);
  await call('hunglv', url, { action: 'approve' });
  const settle = { action: 'settle', evidence: 'Sao kê', bankRef: 'abc', paidAt: '2025-05-11T10:00:00+07:00' };
  await call('hunglv', url, settle, 403);
  await call('hongpt', url, { action: 'uncertain', reason: 'Đang kiểm tra' });
  await call('hunglv', url, { action: 'cancel', reason: 'test' }, 403);
  await call('hongpt', url, settle);
  await call('hongpt', url, settle, 403);
  expect((await call('hapt')).contracts[0].remaining).toBe(400000000);
  const reversal = await call(
    'hapt',
    p,
    { kind: 'reverse', note: 'Hoàn trả', effective: b.effective, reversalOf: created.id, requestId: randomUUID() },
    201,
  );
  const rev = p + '/' + reversal.id;
  await call('hunglv', rev, { action: 'approve' });
  await call('hongpt', rev, settle, 409);
  await call('hongpt', rev, { ...settle, bankRef: 'abc2' });
  expect((await call('hapt')).contracts[0].remaining).toBe(1000000000);
  expect(c.customer).toBeNull();
  expect((await call('hapt', '?customerId=1')).items).toHaveLength(0);
  await call('hapt', p + '/access', { userId: view.items[0].maker, role: 'accountant' }, 403);
  const race = await Promise.all(
    [1, 2].map(() =>
      app.inject({
        method: 'POST',
        url: '/api/v1/transactions' + p,
        payload: { ...b, requestId: randomUUID() },
        headers: { authorization: 'Bearer ' + tokens.hapt },
      }),
    ),
  );
  expect(race.map((r) => r.statusCode).sort()).toEqual([201, 409]);
  const winner = race.find((r) => r.statusCode === 201)!.json();
  await call('hapt', p + '/' + winner.id, { action: 'cancel', reason: 'Hủy thử nghiệm' });
  expect((await call('hapt')).contracts[0].available).toBe(900000000);
  const approved = view.items.find((t: { status: string }) => t.status === 'approved');
  const pending = view.items.find((t: { status: string }) => t.status === 'submitted');
  await call('hunglv', p + '/' + pending.id, { action: 'reject', reason: 'Sai kỳ' });
  await call('hongpt', p + '/' + approved.id, { action: 'uncertain', reason: 'Chưa có phản hồi' });
  await call('hongpt', p + '/' + approved.id, { action: 'failed', reason: 'Ngân hàng từ chối' }, 400);
  await call('hongpt', p + '/' + approved.id, {
    action: 'failed',
    reason: 'Ngân hàng từ chối',
    evidence: 'Xác nhận 1',
  });
  expect((await call('hapt')).contracts[0].available).toBe(1000000000);
  const close = await call(
    'admin',
    p,
    {
      ...b,
      kind: 'close',
      requestId: randomUUID(),
      principal: 1000000000,
      interest: 2000000,
      period: '2025-05',
      tax: 100000,
      fee: 5000,
    },
    201,
  );
  await call('admin', p + '/' + close.id, { action: 'approve' }, 403);
  await call('hunglv', p + '/' + close.id, { action: 'approve' });
  await call('hongpt', p + '/' + close.id, { ...settle, bankRef: 'final', paidAt: '2025-01-01T00:00:00Z' }, 400);
  await call('hongpt', p + '/' + close.id, { ...settle, bankRef: 'final' });
  expect((await call('admin', '?contractId=' + c.id)).contracts[0]).toMatchObject({
    remaining: 0,
    available: 0,
    paid: 17000000,
    closing: 'settled',
  });
  await call(
    'hapt',
    p,
    { ...b, kind: 'interest', requestId: randomUUID(), principal: 0, interest: 1, period: '2025-06' },
    409,
  );
  await expect(db.query('delete from records where id=$1', [c.id])).rejects.toThrow();
  await expect(db.query("update records set data='{}' where id=$1", [c.id])).rejects.toThrow();
  await call('admin', p + '/access', { userId: view.items[0].maker, role: 'none' });
  expect((await call('hapt')).contracts).toHaveLength(0);
  await app.close();
}, 90000);
