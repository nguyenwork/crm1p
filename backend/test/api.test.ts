import { PGlite } from '@electric-sql/pglite';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/build.js';
import { loadConfig } from '../src/config.js';
import { migrate, pgliteDb } from '../src/db.js';
import { seed } from '../src/seed.js';

let app: FastifyInstance;
let admin = '';
let staff = '';
let viewer = '';
const H = (t: string) => ({ authorization: `Bearer ${t}` });

const call = async (method: string, url: string, token?: string, payload?: unknown) => {
  const res = await app.inject({ method: method as 'GET', url: `/api/v1${url}`, headers: token ? H(token) : undefined, payload: payload as object });
  return { status: res.statusCode, body: res.body ? JSON.parse(res.body) : null };
};
const login = async (username: string, password: string) => (await call('POST', '/auth/login', undefined, { username, password }));

beforeAll(async () => {
  const db = pgliteDb(new PGlite());
  await migrate(db);
  await seed(db, { ADMIN_USERNAME: 'admin', ADMIN_PASSWORD: 'Admin#12345' });
  app = await buildApp(db, loadConfig({ JWT_SECRET: 'x'.repeat(40), LOGIN_RATE_LIMIT: '1000' }));
  admin = (await login('admin', 'Admin#12345')).body.accessToken;
  await call('POST', '/users', admin, { name: 'Nhân viên', email: 'nv@x.vn', username: 'nhanvien', password: 'Passw0rd!!', access: 'Nhân viên' });
  await call('POST', '/users', admin, { name: 'Xem', email: 'xem@x.vn', username: 'xemonly', password: 'Passw0rd!!', access: 'Chỉ xem' });
  staff = (await login('nhanvien', 'Passw0rd!!')).body.accessToken;
  viewer = (await login('xemonly', 'Passw0rd!!')).body.accessToken;
}, 60000);
afterAll(() => app.close());

describe('xác thực', () => {
  it('từ chối sai mật khẩu và chưa đăng nhập', async () => {
    expect((await login('admin', 'sai')).status).toBe(401);
    expect((await call('GET', '/apps')).status).toBe(401);
  });
  it('refresh token xoay vòng, dùng lại bị từ chối', async () => {
    const l = (await login('nhanvien', 'Passw0rd!!')).body;
    const r1 = await call('POST', '/auth/refresh', undefined, { refreshToken: l.refreshToken });
    expect(r1.status).toBe(200);
    expect((await call('POST', '/auth/refresh', undefined, { refreshToken: l.refreshToken })).status).toBe(401);
  });
  it('không lộ password_hash', async () => {
    const r = await call('GET', '/users', admin);
    expect(JSON.stringify(r.body)).not.toContain('password');
  });
});

describe('phân quyền', () => {
  it('chỉ quản trị viên sửa siêu dữ liệu', async () => {
    expect((await call('POST', '/apps', staff, { name: 'X', type: 'record' })).status).toBe(403);
    expect((await call('POST', '/users', staff, {})).status).toBe(403);
  });
  it('"Chỉ xem" không ghi được dữ liệu nhưng đọc được', async () => {
    expect((await call('POST', '/apps/customers/records', viewer, { name: 'A' })).status).toBe(403);
    expect((await call('GET', '/apps', viewer)).status).toBe(200);
    expect((await call('GET', '/apps/customers/records', viewer)).status).toBe(400); // dữ liệu khách hàng chưa ở server
  });
});

describe('app, trường, layout', () => {
  it('tạo app có trường mặc định, tên trùng bị chặn', async () => {
    const r = await call('POST', '/apps', admin, { name: 'Hợp đồng', type: 'record', comments: true });
    expect(r.status).toBe(201);
    expect(r.body.id).toBe('hop-dong');
    expect(r.body.fields.map((f: { name: string }) => f.name)).toEqual(['name', 'department', 'note', 'createdAt', 'createdBy', 'updatedAt', 'updatedBy']);
    expect((await call('POST', '/apps', admin, { name: 'hợp đồng', type: 'record' })).status).toBe(409);
  });
  it('thêm, đổi nhãn, ẩn, xóa trường', async () => {
    const add = await call('POST', '/apps/hop-dong/fields', admin, { name: 'contract_value', label: 'Giá trị', kind: 'number' });
    expect(add.status).toBe(201);
    expect((await call('POST', '/apps/hop-dong/fields', admin, { name: 'Bad Name', label: 'x', kind: 'text' })).status).toBe(400);
    expect((await call('POST', '/apps/hop-dong/fields', admin, { name: 'contract_value', label: 'Khác', kind: 'text' })).status).toBe(409);
    const ren = await call('PATCH', '/apps/hop-dong/fields/contract_value', admin, { label: 'Giá trị HĐ', hidden: true });
    expect(ren.body).toMatchObject({ name: 'contract_value', label: 'Giá trị HĐ', hidden: true });
    expect((await call('PATCH', '/apps/hop-dong/fields/name', admin, { hidden: true })).status).toBe(400); // trường cố định
    expect((await call('DELETE', '/apps/hop-dong/fields/createdAt', admin)).status).toBe(400); // trường hệ thống
    expect((await call('DELETE', '/apps/hop-dong/fields/contract_value', admin)).status).toBe(204);
  });
  it('sắp xếp layout giữ trường cố định ở đầu', async () => {
    await call('POST', '/apps/hop-dong/fields', admin, { name: 'signed_date', label: 'Ngày ký', kind: 'date' });
    const names = (await call('GET', '/apps/hop-dong', admin)).body.fields.map((f: { name: string }) => f.name);
    const next = ['name', 'signed_date', ...names.filter((n: string) => n !== 'name' && n !== 'signed_date')];
    expect((await call('PUT', '/apps/hop-dong/layout', admin, { names: next })).status).toBe(200);
    expect((await call('PUT', '/apps/hop-dong/layout', admin, { names: [...next].reverse() })).status).toBe(400);
    expect((await call('PUT', '/apps/hop-dong/layout', admin, { names: next.slice(1) })).status).toBe(400);
  });
});

describe('bản ghi', () => {
  it('CRUD, kiểm tra dữ liệu, tìm kiếm, sắp xếp, phân trang', async () => {
    await call('POST', '/apps/hop-dong/fields', admin, { name: 'amount', label: 'Số tiền', kind: 'number' });
    await call('PATCH', '/apps/hop-dong', admin, { searchFields: ['name', 'amount'] });
    expect((await call('POST', '/apps/hop-dong/records', staff, {})).status).toBe(400); // thiếu tên
    expect((await call('POST', '/apps/hop-dong/records', staff, { name: 'A', amount: 'abc' })).status).toBe(400);
    expect((await call('POST', '/apps/hop-dong/records', staff, { name: 'A', signed_date: '31/12/2026' })).status).toBe(400);
    expect((await call('POST', '/apps/hop-dong/records', staff, { name: 'A', createdAt: '2020-01-01' })).status).toBe(400);
    for (const [n, a] of [['Alpha', 100], ['Beta', 9], ['Gamma', 25]] as const) {
      const r = await call('POST', '/apps/hop-dong/records', staff, { name: n, amount: a, signed_date: '2026-12-01' });
      expect(r.status).toBe(201);
      expect(r.body.createdBy).toBeTruthy();
    }
    const byAmount = await call('GET', '/apps/hop-dong/records?sort=amount&order=asc', staff);
    expect(byAmount.body.items.map((i: { name: string }) => i.name)).toEqual(['Beta', 'Gamma', 'Alpha']); // số, không phải chuỗi
    const search = await call('GET', '/apps/hop-dong/records?q=gam', staff);
    expect(search.body.total).toBe(1);
    const page = await call('GET', '/apps/hop-dong/records?limit=2&page=2&sort=amount&order=asc', staff);
    expect(page.body).toMatchObject({ total: 3, page: 2 });
    expect(page.body.items).toHaveLength(1);
    const id = search.body.items[0].id;
    const up = await call('PATCH', `/apps/hop-dong/records/${id}`, staff, { amount: null, note: 'ok' });
    expect(up.body.amount).toBeUndefined();
    expect(up.body.note).toBe('ok');
    expect((await call('GET', '/apps/hop-dong/records?sort=nope', staff)).status).toBe(400);
    expect((await call('GET', '/apps/users/records', staff)).status).toBe(400);
    expect((await call('DELETE', `/apps/hop-dong/records/${id}`, staff)).status).toBe(403);
    expect((await call('DELETE', `/apps/hop-dong/records/${id}`, admin)).status).toBe(204);
    expect((await call('GET', `/apps/hop-dong/records/${id}`, staff)).status).toBe(404);
  });
  it('bình luận chỉ khi app bật', async () => {
    const rec = (await call('POST', '/apps/hop-dong/records', staff, { name: 'C' })).body;
    expect((await call('POST', `/apps/hop-dong/records/${rec.id}/comments`, staff, { text: 'Xin chào' })).status).toBe(201);
    expect((await call('GET', `/apps/hop-dong/records/${rec.id}/comments`, staff)).body.items).toHaveLength(1);
    await call('POST', '/apps', admin, { name: 'Không bình luận', type: 'record' });
    const cust = (await call('POST', '/apps/khong-binh-luan/records', staff, { name: 'KH' })).body;
    expect((await call('GET', `/apps/khong-binh-luan/records/${cust.id}/comments`, staff)).status).toBe(400);
  });
});

describe('quan hệ', () => {
  let relId = '';
  it('chuẩn bị app khách hàng thử', async () => { expect((await call('POST', '/apps', admin, { name: 'KH', type: 'profile' })).status).toBe(201); });
  it('tạo quan hệ 1-n tạo trường ở hai bên', async () => {
    const r = await call('POST', '/relations', admin, { appA: 'kh', appB: 'hop-dong', type: '1-n', nameA: 'contracts', nameB: 'customer', labelA: 'Hợp đồng', labelB: 'Khách hàng' });
    expect(r.status).toBe(201);
    relId = r.body.id;
    const meta = (await call('GET', '/apps', admin)).body;
    const names = (id: string) => meta.apps.find((a: { id: string }) => a.id === id).fields.map((f: { name: string }) => f.name);
    expect(names('kh')).toContain('contracts');
    expect(names('hop-dong')).toContain('customer');
    expect((await call('POST', '/relations', admin, { appA: 'kh', appB: 'hop-dong', type: '1-1', nameA: 'contracts', nameB: 'x', labelA: 'a', labelB: 'b' })).status).toBe(409);
  });
  it('giữ đúng số lượng liên kết 1-n', async () => {
    const c1 = (await call('POST', '/apps/kh/records', staff, { name: 'KH1' })).body.id;
    const c2 = (await call('POST', '/apps/kh/records', staff, { name: 'KH2' })).body.id;
    const h1 = (await call('POST', '/apps/hop-dong/records', staff, { name: 'H1' })).body.id;
    const h2 = (await call('POST', '/apps/hop-dong/records', staff, { name: 'H2' })).body.id;
    expect((await call('PUT', `/apps/kh/records/${c1}/links/contracts`, staff, { ids: [h1, h2] })).body.contracts).toEqual([h1, h2].sort());
    // phía "n" chỉ có một khách hàng: gán h1 cho KH2 sẽ gỡ khỏi KH1
    await call('PUT', `/apps/kh/records/${c2}/links/contracts`, staff, { ids: [h1] });
    expect((await call('GET', `/apps/kh/records/${c1}`, staff)).body.contracts).toEqual([h2]);
    expect((await call('GET', `/apps/hop-dong/records/${h1}`, staff)).body.customer).toEqual([c2]);
    // phía "1" chỉ nhận một bản ghi
    expect((await call('PUT', `/apps/hop-dong/records/${h2}/links/customer`, staff, { ids: [c1, c2] })).status).toBe(400);
    expect((await call('PUT', `/apps/hop-dong/records/${h2}/links/customer`, staff, { ids: ['00000000-0000-4000-8000-000000000000'] })).status).toBe(400);
    // xóa bản ghi dọn liên kết
    await call('DELETE', `/apps/hop-dong/records/${h1}`, admin);
    expect((await call('GET', `/apps/kh/records/${c2}`, staff)).body.contracts).toEqual([]);
  });
  it('xóa quan hệ gỡ cả hai trường', async () => {
    expect((await call('DELETE', `/relations/${relId}`, admin)).status).toBe(204);
    const meta = (await call('GET', '/apps', admin)).body;
    expect(JSON.stringify(meta.apps)).not.toContain('"contracts"');
    expect(meta.relations.some((r: { id: string }) => r.id === relId)).toBe(false);
  });
});

describe('liên kết tới app có dữ liệu ở phía app và tab quan hệ', () => {
  it('liên kết bản ghi app tùy chỉnh với khách hàng (external), bật hiển thị dạng tab', async () => {
    await call('POST', '/apps', admin, { name: 'Hóa đơn', type: 'record' });
    const rel = (await call('POST', '/relations', admin, { appA: 'customers', appB: 'hoa-don', type: '1-n', nameA: 'invoices', nameB: 'customer', labelA: 'Hóa đơn', labelB: 'Khách hàng' })).body;
    const inv = (await call('POST', '/apps/hoa-don/records', staff, { name: 'HĐ 1' })).body.id;
    const customer = (await call('POST', '/business/customers', staff, {name:'KH', phone:'0900000000', type:'Cá nhân', cif:'123456789'})).body.id;
    const log = (await call('POST', '/business/calls', staff, {phone:'0900000000',callee:'KH',customerId:customer})).body.id;
    expect(customer).toBeTruthy();
    expect(log).toBeTruthy();
    expect((await call('PUT', `/relations/${rel.id}/links`, staff, { side: 'a', recordId: customer, ids: [inv] })).status).toBe(200);
    expect((await call('GET', `/apps/hoa-don/records/${inv}`, staff)).body.customer).toEqual([customer]);
    // liên kết giữa app hệ thống (Khách hàng - Cuộc gọi) đọc lại được qua /relation-links
    const callRel = (await call('GET', '/relations', staff)).body.items.find((r: { appA: string; appB: string }) => r.appA === 'customers' && r.appB === 'calls');
    expect((await call('PUT', `/relations/${callRel.id}/links`, staff, { side: 'b', recordId: log, ids: [customer] })).status).toBe(200);
    const all = (await call('GET', '/relation-links', staff)).body.items;
    expect(all).toContainEqual({ relId: callRel.id, aId: customer, bId: log });
    expect((await call('GET', '/relation-links', viewer)).body.items).not.toContainEqual({ relId: callRel.id, aId: customer, bId: log });
    expect((await call('PUT', `/relations/${rel.id}/links`, staff, { side: 'b', recordId: inv, ids: [customer, 'customer-2'] })).status).toBe(400);
    expect((await call('PUT', `/relations/${rel.id}/links`, viewer, { side: 'a', recordId: customer, ids: [] })).status).toBe(403);
    expect((await call('PUT', `/relations/${rel.id}/links`, staff, { side: 'a', recordId: customer, ids: ['khong-ton-tai'] })).status).toBe(400);
    const tab = await call('PATCH', '/apps/customers/fields/invoices', admin, { showTab: true });
    expect(tab.body.showTab).toBe(true);
    expect((await call('PATCH', '/apps/customers/fields/name', admin, { showTab: true })).status).toBe(400);
    const meta = (await call('GET', '/apps', admin)).body;
    expect(meta.apps.find((a: { id: string }) => a.id === 'customers').fields.find((f: { name: string }) => f.name === 'invoices').showTab).toBe(true);
  });
});

describe('xóa app', () => {
  it('xóa app tùy chỉnh kèm bản ghi, không xóa app hệ thống', async () => {
    expect((await call('DELETE', '/apps/customers', admin)).status).toBe(400);
    expect((await call('DELETE', '/apps/hop-dong', admin)).status).toBe(204);
    expect((await call('GET', '/apps/hop-dong', admin)).status).toBe(404);
  });
});

describe('Rocket.Chat', () => {
  const rcConfig = loadConfig({ JWT_SECRET: 'x'.repeat(40), ROCKETCHAT_URL: 'https://chat.test/', ROCKETCHAT_ADMIN_USER_ID: 'adm', ROCKETCHAT_ADMIN_TOKEN: 'tok' });
  it('báo 503 khi chưa cấu hình', async () => {
    expect((await call('GET', '/chat/session', staff)).status).toBe(503);
    expect((await call('GET', '/chat/open', staff)).status).toBe(503);
  });
  it('cấp token và đọc chat đang mở của đúng người dùng', async () => {
    const seen: string[] = [];
    const fetchFn = (async (url: string, init?: { headers?: Record<string, string> }) => {
      seen.push(String(url));
      const privileged = /users\.|livechat\/rooms/.test(String(url));
      expect(init?.headers?.['X-Auth-Token']).toBe(privileged ? 'tok' : 'T0KEN');
      const u = String(url);
      const json = (o: unknown) => new Response(JSON.stringify(o), { status: 200 });
      if (u.includes('users.createToken')) return json({ success: true, data: { userId: 'rc1', authToken: 'T0KEN' } });
      if (u.includes('users.info')) return json({ user: { _id: 'rc1' } });
      if (u.includes('livechat/inquiries.queuedForUser')) return json({inquiries:[{_id:'iq',rid:'room2',name:'B'}]});
      if (u.includes('livechat/inquiries.getOne')) return json({inquiry:{_id:'iq'}});
      if (u.includes('subscriptions.get')) return json({update:[{rid:'r1',unread:2}]});
      if (u.includes('livechat/r1/messages')) return json({messages:[{_id:'msg',u:{_id:'rc1',username:'admin'},ts:'2026-12-25T00:00:00Z',msg:'Xin chào'}]});
      if (u.includes('livechat/rooms?open=false')) return json({rooms:[]});
      if (/inquiries.take|chat.postMessage|room.closeByUser|subscriptions.read/.test(u)) return json({success:true});
      if (u.includes('livechat/rooms')) return json({ total: 1, rooms: [{ _id: 'r1', servedBy:{_id:'rc1'}, fname: 'Nguyễn Văn A', ts: '2026-12-24T01:00:00Z', v: { phone: [{ phoneNumber: '0901234567' }], visitorEmails: [{ address: 'a@x.vn' }] } }] });
      return new Response('{}', { status: 404 });
    }) as unknown as typeof fetch;
    const db = pgliteDb(new PGlite());
    await migrate(db);
    await seed(db, { ADMIN_USERNAME: 'admin', ADMIN_PASSWORD: 'Admin#12345' });
    const a2 = await buildApp(db, rcConfig, { fetchFn });
    const tok = (await (async () => JSON.parse((await a2.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { username: 'admin', password: 'Admin#12345' } })).body).accessToken)());
    const s = await a2.inject({ method: 'GET', url: '/api/v1/chat/session', headers: H(tok) });
    expect(JSON.parse(s.body)).toEqual({ url: 'https://chat.test', userId: 'rc1', authToken: 'T0KEN' });
    const o = JSON.parse((await a2.inject({ method: 'GET', url: '/api/v1/chat/open', headers: H(tok) })).body);
    expect(o.total).toBe(1);
    expect(o.items[0]).toMatchObject({ id: 'r1', visitorName: 'Nguyễn Văn A', phone: '0901234567', email: 'a@x.vn' });
    expect(seen.some((u) => u.includes('agents[]=rc1') || u.includes('agents%5B%5D=rc1'))).toBe(true);
    const inbox = await a2.inject({method:'GET',url:'/api/v1/chat/inbox',headers:H(tok)});
    expect(inbox.json().items).toMatchObject([{id:'rc_r1',unread:2},{id:'rc_room2',inquiryId:'iq'}]);
    const messages = await a2.inject({method:'GET',url:'/api/v1/chat/rc_r1/messages',headers:H(tok)});
    expect(messages.json().items[0].text).toBe('Xin chào');
    const action = (id:string,payload:object)=>a2.inject({method:'POST',url:'/api/v1/chat/'+id+'/action',headers:H(tok),payload});
    expect((await action('rc_room2',{type:'take',inquiryId:'old'})).statusCode).toBe(409);
    expect((await action('rc_room2',{type:'take',inquiryId:'iq'})).statusCode).toBe(200);
    for (const type of ['send','read','close']) expect((await action('rc_r1',{type,text:'Xin chào'})).statusCode).toBe(200);
    const create = async (path:string,payload:object) => a2.inject({method:'POST',url:'/api/v1/business/'+path,headers:H(tok),payload});
    const customerId = (await create('customers',{name:'A',cif:'123456788',phone:'0901234567',type:'Cá nhân'})).json().id;
    const other = (await create('customers',{name:'B',cif:'123456787',phone:'0901234568',type:'Cá nhân'})).json().id;
    expect((await create('cases',{customerId,title:'Tư vấn',chatId:'rc_r1'})).statusCode).toBe(201);
    expect((await create('cases',{customerId:other,title:'Sai khách',chatId:'rc_r1'})).statusCode).toBe(409);
    expect((await db.query("select id from records where app_id='cases'")).rows).toHaveLength(1);
    await a2.close();
  }, 60000);
});

describe('phạm vi dữ liệu', () => {
  it('chỉ quản trị viên thêm được trường phân công đúng kiểu', async () => {
    const created = await call('POST', '/apps', admin, { name: 'Phân công', type: 'record' });
    const path = '/apps/' + created.body.id + '/fields';
    const field = { name: 'assignee', kind: 'user', label: 'Người xử lý' };
    expect((await call('POST', path, staff, field)).status).toBe(403);
    expect((await call('POST', path, admin, { ...field, kind: 'text' })).status).toBe(400);
    expect((await call('POST', path, admin, field)).status).toBe(201);
    expect((await call('DELETE', path + '/assignee', admin)).status).toBe(400);
  });
  it('lọc trước phân trang, đổi quyền khi chuyển giao và khi rời bộ phận', async () => {
    const dept = (await call('POST', '/departments', admin, { name: 'Nhóm A' })).body.id;
    const manager = (await call('POST', '/users', admin, {
      name: 'Quản lý A', username: 'managerA', email: 'manager@x.vn', password: 'Passw0rd!!',
      access: 'Quản lý', departmentIds: [dept],
    })).body;
    const token = (await login('managerA', 'Passw0rd!!')).body.accessToken;
    const employee = (await call('GET', '/me', staff)).body.id;
    const reader = (await call('GET', '/me', viewer)).body.id;
    await call('PATCH', '/users/' + employee, admin, { departmentIds: [dept] });
    const appId = (await call('POST', '/apps', admin, { name: 'Quyền', type: 'workItem', comments: true })).body.id;
    const path = '/apps/' + appId + '/records';
    const create = await call('POST', path, admin, { name: 'Riêng', status: 'Mới', department: dept, assignee: reader });
    expect(create.status).toBe(201);
    const url = path + '/' + create.body.id;
    expect((await call('GET', path + '?limit=1', staff)).body).toMatchObject({ total: 0, items: [] });
    expect((await call('GET', url, viewer)).status).toBe(200);
    expect((await call('PATCH', url, viewer, { name: 'X' })).status).toBe(403);
    expect((await call('GET', url + '/comments', staff)).status).toBe(404);
    expect((await call('POST', url + '/comments', staff, { text: 'X' })).status).toBe(404);
    expect((await call('PATCH', url, staff, { name: 'X' })).status).toBe(404);
    expect((await call('GET', path, token)).body.total).toBe(1);
    expect((await call('PATCH', url, token, { assignee: employee })).status).toBe(200);
    expect((await call('PATCH', url, token, { assignee: reader })).status).toBe(403);
    expect((await call('GET', url, viewer)).status).toBe(404);
    expect((await call('PATCH', url, staff, { assignee: null })).status).toBe(403);
    expect((await call('PATCH', url, staff, { note: 'OK' })).status).toBe(200);
    expect((await call('DELETE', url, token)).status).toBe(403);
    await call('PATCH', '/users/' + manager.id, admin, { departmentIds: [] });
    expect((await call('GET', url, token)).status).toBe(404);
    expect((await call('GET', url, admin)).status).toBe(200);
  });

  it('ẩn liên kết ngoài phạm vi và giữ nguyên khi cập nhật bị từ chối', async () => {
    const a = (await call('POST', '/apps', admin, { name: 'Nguồn', type: 'record' })).body.id;
    const b = (await call('POST', '/apps', admin, { name: 'Đích', type: 'record' })).body.id;
    const rel = (await call('POST', '/relations', admin, { appA: a, appB: b, type: '1-n', nameA: 'targets', nameB: 'source', labelA: 'B', labelB: 'A' })).body;
    const source = (await call('POST', '/apps/' + a + '/records', staff, { name: 'A' })).body.id;
    const target = (await call('POST', '/apps/' + b + '/records', admin, { name: 'B' })).body.id;
    const url = '/apps/' + a + '/records/' + source;
    const links = '/relations/' + rel.id + '/links';
    const body = { side: 'a', recordId: source, ids: [target] };
    expect((await call('PUT', links, staff, body)).status).toBe(400);
    expect((await call('PUT', links, admin, body)).status).toBe(200);
    expect((await call('GET', url, staff)).body.targets).toEqual([]);
    expect((await call('PUT', url + '/links/targets', staff, { ids: [] })).status).toBe(400);
    expect((await call('GET', url, admin)).body.targets).toEqual([target]);
  });
});

describe('đồng bộ nghiệp vụ', () => {
  it('giữ Case duy nhất khi tạo đồng thời, kiểm tra quyền và ràng buộc dữ liệu', async () => {
    const payload = {name:'Khách thử', phone:'0912123456', type:'Cá nhân', cif:'111222333'};
    const customer = await call('POST','/business/customers',staff,payload);
    expect(customer.status).toBe(201);
    expect((await call('POST','/business/customers',staff,payload)).status).toBe(409);
    const customerId = customer.body.id;
    const create = () => call('POST','/business/cases',staff,{title:'Yêu cầu',customerId});
    const [one,two] = await Promise.all([create(),create()]);
    expect(one.status).toBe(201);
    expect(two.status).toBe(201);
    expect(one.body.id).not.toBe(two.body.id);
    const caseNum = one.body.id;
    const task = await call('POST','/business/tasks',staff,{caseNum,title:'Gọi lại',prio:'Normal',due:'17:00 · 12/12/2026'});
    expect(task.status).toBe(201);
    expect((await call('PATCH','/business/tasks/'+task.body.id,staff,{status:'Started'})).status).toBe(200);
    expect((await call('POST','/apps/cases/records/'+caseNum+'/comments',staff,{text:'Đã gọi'})).status).toBe(201);
    const state = (await call('GET','/business',staff)).body;
    expect(state.items).toContainEqual(expect.objectContaining({id:task.body.id,data:expect.objectContaining({status:'Started'})}));
    expect(state.comments).toContainEqual(expect.objectContaining({record_id:caseNum,text:'Đã gọi'}));
    expect((await call('GET','/business',viewer)).body.items.some((r:{id:string})=>r.id===caseNum)).toBe(false);
    expect((await call('DELETE','/business/cases/'+caseNum,staff)).status).toBe(403);
    expect((await call('DELETE','/business/cases/'+caseNum,admin)).status).toBe(409);
    expect((await call('DELETE','/business/customers/'+customerId,admin)).status).toBe(409);
    expect((await call('POST','/business/calls',staff,{phone:'123',callee:'KH',customerId:'missing'})).status).toBe(400);
    expect((await call('GET','/business',staff)).body.items).toHaveLength(state.items.length);
  });
});
