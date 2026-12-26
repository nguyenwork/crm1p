import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/build.js';
import { loadConfig } from '../src/config.js';
import { migrate, pgliteDb } from '../src/db.js';
import { seed, seedDemo } from '../src/seed.js';

describe('dữ liệu demo', () => {
  it('tạo 5 bộ phận, 13 người dùng, 20 hợp đồng gắn 7 khách hàng; chạy lại không trùng', async () => {
    const db = pgliteDb(new PGlite());
    await migrate(db);
    await seed(db, { ADMIN_USERNAME: 'admin', ADMIN_PASSWORD: 'Admin#12345' });
    await seedDemo(db);
    await seedDemo(db);
    const app = await buildApp(db, loadConfig({ JWT_SECRET: 'x'.repeat(40) }));
    const login = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { username: 'admin', password: 'Admin#12345' } });
    const h = { authorization: `Bearer ${login.json().accessToken}` };
    const deps = (await app.inject({ method: 'GET', url: '/api/v1/departments', headers: h })).json().items;
    expect(deps.map((d: { name: string; memberCount: number }) => [d.name, d.memberCount]).sort()).toEqual([
      ['Dịch vụ khách hàng', 5], ['Dịch vụ vận hành', 2], ['Kế toán', 2], ['Pháp chế', 2], ['Đơn vị kinh doanh', 2],
    ].sort());
    const list = (await app.inject({ method: 'GET', url: '/api/v1/apps/hop-dong/records?limit=100', headers: h })).json();
    expect(list.total).toBe(20);
    expect(list.items[0].id).toMatch(/^[0-9a-z]{15}$/);
    const perCustomer: Record<string, number> = {};
    for (const r of list.items) for (const c of r.customer) perCustomer[c] = (perCustomer[c] ?? 0) + 1;
    expect(Object.keys(perCustomer)).toHaveLength(7);
    expect(Object.values(perCustomer).sort()).toEqual([1, 1, 2, 3, 4, 4, 5].map(Number).sort());
    expect(new Set(list.items.map((r: { contract_type: string }) => r.contract_type))).toEqual(new Set(['KSInvest', 'KSHPlus', 'KSCoop', 'Bond']));
    const meta = (await app.inject({ method: 'GET', url: '/api/v1/apps/hop-dong', headers: h })).json();
    expect(meta.fields.map((f: { name: string }) => f.name)).not.toContain('department');
    const tab = (await app.inject({ method: 'GET', url: '/api/v1/apps/customers', headers: h })).json().fields.find((f: { name: string }) => f.name === 'contracts');
    expect(tab.showTab).toBe(true);
    const business = async () => (await app.inject({ method:'GET',url:'/api/v1/business',headers:h })).json();
    const state = await business();
    for (const [key,count] of Object.entries({customers:20,cases:18,tasks:17,calls:1})) {
      expect(state.items.filter((r:{app_id:string})=>r.app_id===key)).toHaveLength(count);
    }
    expect(state.emails).toHaveLength(3);
    const reply = (parentId:string,caseId='12335',deliver=false)=>app.inject({
      method:'POST',url:'/api/v1/cases/'+caseId+'/emails',headers:h,
      payload:{parentId,to:'wrong@example.org',subject:'Đổi chủ đề',body:'Đã nhận',deliver}
    });
    expect((await reply('email-1','12353')).statusCode).toBe(404);
    expect((await reply('email-1','12335',true)).statusCode).toBe(409);
    for(const parent of ['email-1','email-2']){
      const sent = await reply(parent);
      expect(sent.statusCode).toBe(201);
      const result = (await business()).emails.find((r:{id:string})=>r.id===sent.json().id);
      expect(result).toMatchObject({to:'khanhnv@gmail.com',parentId:parent,threadId:'email-1',delivery:'local'});
      expect(result.subject).toMatch(/^Re: V\/v/);
    }
    await app.close();
  }, 60000);
});
