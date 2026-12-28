import { PGlite } from '@electric-sql/pglite';
import { it, expect } from 'vitest';
import { migrate, pgliteDb } from '../src/db.js';
import { seed, seedDemo } from '../src/seed.js';
import { buildApp } from '../src/build.js';
import { loadConfig } from '../src/config.js';

it('chỉ tra cứu giao dịch từ nguồn theo phạm vi hợp đồng và quyền xem', async () => {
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
  expect(c.customer).toBeNull();
  expect(c.make).toBeUndefined();
  expect(view.items[0]).toMatchObject({ source: 'demo', status: 'pending', id: 'GD-MAU-005' });
  expect(Number(view.items[1].net)).toBe(11400000);
  expect((await call('hapt', '?customerId=1')).items).toHaveLength(0);
  expect((await call('admin', '?customerId=1')).items).toHaveLength(5);
  for (const user of ['admin', 'hunglv', 'hapt', 'hongpt', 'tuanvm']) {
    await call(user, p, { kind: 'withdraw' }, 404);
    await call(user, p + '/GD-MAU-005', { action: 'settle' }, 404);
    expect((await call(user)).items.length).toBe(5);
  }
  const userId = (await db.query("select id from users where username='hapt'")).rows[0].id;
  await call('hunglv', p + '/access', { userId, role: 'read' }, 403);
  await call('admin', p + '/access', { userId, role: 'maker' }, 400);
  await call('admin', p + '/access', { userId, role: 'none' });
  await seedDemo(db);
  expect((await call('hapt')).items).toHaveLength(0);
  await call('admin', p + '/access', { userId, role: 'read' });
  expect((await call('hapt')).items).toHaveLength(5);
  await app.close();
}, 90000);
