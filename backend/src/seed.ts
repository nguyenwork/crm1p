// Dữ liệu khởi tạo, chạy lại nhiều lần vẫn an toàn: app hệ thống + tài khoản quản trị đầu tiên.
import { hash } from '@node-rs/argon2';
import type { Db } from './db.js';
import { insertFields, nextPosition, type FieldDef } from './lib/meta.js';

const t = (name: string, label: string, extra: Partial<FieldDef> = {}): FieldDef => ({ name, label, kind: 'text', ...extra });
const audit4: FieldDef[] = [
  { name: 'createdAt', label: 'Ngày tạo', kind: 'datetime', auto: true },
  { name: 'createdBy', label: 'Tạo bởi', kind: 'user', auto: true },
  { name: 'updatedAt', label: 'Chỉnh sửa lúc', kind: 'datetime', auto: true },
  { name: 'updatedBy', label: 'Chỉnh sửa bởi', kind: 'user', auto: true },
];

type SystemApp = { id: string; name: string; type: string; icon: string; comments: boolean; backing: 'table' | 'records' | 'external'; sortField: string; sortOrder: 'asc' | 'desc'; search: string[]; fields: FieldDef[] };

/** Quan hệ giữa app hệ thống (khớp src/data/customApps.ts của app): chat/cuộc gọi thuộc về khách hàng, một chat có nhiều case. */
const SYSTEM_RELATIONS: { a: string; b: string; type: '1-n'; nameA: string; nameB: string; labelA: string; labelB: string; tabA?: boolean }[] = [
  { a: 'customers', b: 'chats', type: '1-n', nameA: 'chats', nameB: 'customer', labelA: 'Chat', labelB: 'Khách hàng', tabA: true },
  { a: 'chats', b: 'cases', type: '1-n', nameA: 'cases', nameB: 'chat', labelA: 'Case', labelB: 'Chat', tabA: true },
  { a: 'customers', b: 'calls', type: '1-n', nameA: 'calls', nameB: 'customer', labelA: 'Cuộc gọi', labelB: 'Khách hàng', tabA: true },
];

/** Khớp các app hệ thống của crm1p (src/apps/registry.ts, src/apps/systemFields.ts). */
export const SYSTEM_APPS: SystemApp[] = [
  {
    id: 'customers', name: 'Khách hàng', type: 'profile', icon: 'users', comments: false, backing: 'external', sortField: 'createdAt', sortOrder: 'desc', search: ['name', 'phone', 'cif'],
    fields: [
      t('name', 'Tên khách hàng', { required: true }),
      { name: 'customer_type', label: 'Loại khách hàng', kind: 'select', options: ['Cá nhân', 'Doanh nghiệp'] },
      { name: 'phone', label: 'Số điện thoại', kind: 'phone' },
      { name: 'email', label: 'Email', kind: 'email' },
      t('cif', 'CIF'),
      { name: 'department', label: 'Bộ phận', kind: 'department' },
      { name: 'note', label: 'Ghi chú', kind: 'longtext' },
      ...audit4,
    ],
  },
  {
    id: 'chats', name: 'Chat', type: 'record', icon: 'chat', comments: false, backing: 'external', sortField: 'createdAt', sortOrder: 'desc', search: ['name'],
    fields: [t('name', 'Tên khách', { required: true }), { name: 'phone', label: 'Số điện thoại', kind: 'phone' }, { name: 'email', label: 'Email', kind: 'email' }, { name: 'status', label: 'Trạng thái', kind: 'select', options: ['Hàng chờ', 'Đang mở', 'Đã đóng'] }, ...audit4],
  },
  {
    id: 'calls', name: 'Cuộc gọi', type: 'record', icon: 'phone', comments: false, backing: 'external', sortField: 'createdAt', sortOrder: 'desc', search: ['name'],
    fields: [t('name', 'Người nhận', { required: true }), { name: 'phone', label: 'Số điện thoại', kind: 'phone' }, { name: 'status', label: 'Trạng thái', kind: 'select', options: ['Đang gọi', 'Đã kết thúc'] }, ...audit4],
  },
  {
    id: 'cases', name: 'Case', type: 'workItem', icon: 'case', comments: true, backing: 'external', sortField: 'createdAt', sortOrder: 'desc', search: ['name'],
    fields: [
      t('name', 'Tên case', { required: true }),
      { name: 'status', label: 'Trạng thái', kind: 'select', options: ['Mới', 'Đang xử lý', 'Hoàn thành', 'Đã hủy'], required: true },
      { name: 'assignee', label: 'Người xử lý', kind: 'user' },
      { name: 'priority', label: 'Mức ưu tiên', kind: 'select', options: ['Thấp', 'Trung bình', 'Cao', 'Khẩn'] },
      { name: 'department', label: 'Bộ phận', kind: 'department' },
      { name: 'note', label: 'Ghi chú', kind: 'longtext' },
      ...audit4,
    ],
  },
  {
    id: 'tasks', name: 'Task', type: 'workItem', icon: 'task', comments: true, backing: 'external', sortField: 'createdAt', sortOrder: 'desc', search: ['name'],
    fields: [
      t('name', 'Tên task', { required: true }),
      { name: 'status', label: 'Trạng thái', kind: 'select', options: ['Mới', 'Đang xử lý', 'Hoàn thành', 'Đã hủy'], required: true },
      { name: 'assignee', label: 'Người xử lý', kind: 'user' },
      { name: 'task_type', label: 'Loại', kind: 'select', options: ['Gọi', 'Email', 'Họp', 'Khác'] },
      { name: 'due_date', label: 'Hạn xử lý', kind: 'date' },
      { name: 'department', label: 'Bộ phận', kind: 'department' },
      { name: 'note', label: 'Ghi chú', kind: 'longtext' },
      ...audit4,
    ],
  },
  {
    id: 'documents', name: 'Tài liệu', type: 'record', icon: 'document', comments: false, backing: 'external', sortField: 'createdAt', sortOrder: 'desc', search: ['name', 'code'],
    fields: [
      t('name', 'Tên tài liệu', { required: true }),
      t('code', 'Mã tài liệu'),
      { name: 'issued_date', label: 'Ngày ban hành', kind: 'date' },
      { name: 'department', label: 'Bộ phận', kind: 'department' },
      { name: 'note', label: 'Ghi chú', kind: 'longtext' },
      ...audit4,
    ],
  },
  { id: 'users', name: 'Người dùng', type: 'profile', icon: 'user', comments: false, backing: 'table', sortField: 'name', sortOrder: 'asc', search: ['name'], fields: [t('name', 'Họ tên', { required: true }), { name: 'email', label: 'Email', kind: 'email' }, { name: 'phone', label: 'Số điện thoại', kind: 'phone' }] },
  { id: 'departments', name: 'Bộ phận', type: 'catalog', icon: 'building', comments: false, backing: 'table', sortField: 'name', sortOrder: 'asc', search: ['name'], fields: [t('name', 'Tên bộ phận', { required: true }), { name: 'description', label: 'Mô tả', kind: 'longtext' }] },
];

export async function seed(db: Db, env: Record<string, string | undefined> = process.env) {
  await db.tx(async (tx) => {
    for (const a of SYSTEM_APPS) {
      if ((await tx.query('select 1 from apps where id = $1', [a.id])).rows.length) continue;
      // sort_field của app bảng riêng là cột name, không phải trường ngày: bỏ qua kiểm tra ở đây vì chỉ route /apps kiểm tra.
      await tx.query('insert into apps (id, name, type, icon, comments, is_system, backing, sort_field, sort_order, search_fields) values ($1,$2,$3,$4,$5,true,$6,$7,$8,$9)',
        [a.id, a.name, a.type, a.icon, a.comments, a.backing, a.sortField, a.sortOrder, a.search]);
      await insertFields(tx, a.id, a.fields.map((f) => ({ ...f, system: true })));
    }
    for (const r of SYSTEM_RELATIONS) {
      if ((await tx.query('select 1 from relations where app_a = $1 and app_b = $2 and name_a = $3', [r.a, r.b, r.nameA])).rows.length) continue;
      const id = (await tx.query<{ id: string }>('insert into relations (app_a, app_b, type, name_a, name_b) values ($1,$2,$3,$4,$5) returning id', [r.a, r.b, r.type, r.nameA, r.nameB])).rows[0].id;
      await insertFields(tx, r.a, [{ name: r.nameA, label: r.labelA, kind: 'relation', relationId: id, side: 'a' }], await nextPosition(tx, r.a));
      if (r.tabA) await tx.query('update fields set show_tab = true where app_id = $1 and name = $2', [r.a, r.nameA]);
      await insertFields(tx, r.b, [{ name: r.nameB, label: r.labelB, kind: 'relation', relationId: id, side: 'b' }], await nextPosition(tx, r.b));
    }
    const hasUser = (await tx.query('select 1 from users limit 1')).rows.length > 0;
    const username = env.ADMIN_USERNAME;
    const password = env.ADMIN_PASSWORD;
    if (!hasUser && username && password) {
      if (password.length < 8) throw new Error('ADMIN_PASSWORD tối thiểu 8 ký tự.');
      await tx.query('insert into users (name, email, username, password_hash, access) values ($1,$2,$3,$4,$5)',
        [env.ADMIN_NAME || 'Quản trị viên', (env.ADMIN_EMAIL || `${username}@example.com`).toLowerCase(), username, await hash(password), 'Quản trị viên']);
    }
  });
}

/** Dữ liệu demo: bộ phận, người dùng, app Hợp đồng + 20 hợp đồng gắn 7 khách hàng. Chạy lại không tạo trùng. */
export async function seedDemo(db: Db) {
  const { DEMO_DEPARTMENTS, DEMO_USERS, DEMO_PASSWORD, DEMO_CASES, DEMO_TASKS, DEMO_CALLS, DEMO_EMAILS, DEMO_CUSTOMERS, DEMO_CONTRACTS, CONTRACT_TYPES, CONTRACT_STATUSES } = await import('./demo-data.js');
  await db.tx(async (tx) => {
    const deptId = new Map<string, string>();
    for (const d of DEMO_DEPARTMENTS) {
      const ex = await tx.query<{ id: string }>('select id from departments where name = $1', [d.name]);
      deptId.set(d.name, ex.rows[0]?.id ?? (await tx.query<{ id: string }>('insert into departments (name, description) values ($1,$2) returning id', [d.name, d.description])).rows[0].id);
    }
    const passwordHash = await hash(DEMO_PASSWORD);
    for (const u of DEMO_USERS) {
      if ((await tx.query('select 1 from users where username = $1', [u.username])).rows.length) continue;
      const r = await tx.query<{ id: string }>('insert into users (name, email, username, password_hash, access, position) values ($1,$2,$3,$4,$5,$6) returning id',
        [u.name, `${u.username}@congty.example`, u.username, passwordHash, u.access, u.position]);
      await tx.query('insert into user_departments (user_id, department_id) values ($1,$2)', [r.rows[0].id, deptId.get(u.department)]);
    }

    const owner = (await tx.query<{ id: string }>(`select id from users where access = 'Quản trị viên' order by created_at limit 1`)).rows[0]?.id ?? null;
    // Chỉ nối dữ liệu mẫu khi cả mã và CIF khớp. Không ghi đè dữ liệu có sẵn.
    const users = new Map((await tx.query<{name:string;id:string}>('select name,id from users')).rows.map(u=>[u.name,u.id]));
    const instant = (stamp:string) => {
      const [time,date] = stamp.split(' · ');
      return date.split('/').reverse().join('-')+'T'+time+':00+07:00';
    };
    const available = new Set<string>();
    for (const {id, createdAt, ...data} of DEMO_CUSTOMERS) {
      await tx.query("insert into records(id,app_id,data,created_by,updated_by,created_at) values($1,'customers',$2,$3,$3,$4) on conflict do nothing",
        [id, JSON.stringify(data),owner,instant('09:00 · '+createdAt)]);
      if ((await tx.query("select 1 from records where id=$1 and app_id='customers' and data->>'cif'=$2",[id,data.cif])).rows.length) available.add(id);
    }
    const cases = new Set<string>();
    for (const {num,created,department,by,assignee,...data} of DEMO_CASES) {
      if (!available.has(data.customerId)) continue;
      const inserted = await tx.query(`insert into records(id,app_id,data,created_by,updated_by,created_at)
        values($1,'cases',$2,$3,$3,$4) on conflict do nothing returning id`,
        [num,JSON.stringify({...data,department:deptId.get(department),assignee:users.get(assignee) ?? owner ?? undefined}),users.get(by)??owner,instant(created)]);
      if (inserted.rows.length) cases.add(num);
    }
    for (const {id,createdAt,by,assignee,...data} of DEMO_TASKS) {
      if (!cases.has(data.caseNum)) continue;
      const dept = DEMO_CASES.find(c=>c.num===data.caseNum)!.department;
      await tx.query("insert into records(id,app_id,data,created_by,updated_by,created_at) values($1,'tasks',$2,$3,$3,$4) on conflict do nothing",
        ['demo-task-'+id, JSON.stringify({...data,assignee:users.get(assignee) ?? owner ?? undefined,department:deptId.get(dept)}),users.get(by)??owner,instant(createdAt)]);
    }
    for (const e of DEMO_EMAILS) {
      if (!cases.has(e.parentCaseNum)) continue;
      const parent = e.id === 'email-2' ? 'email-1' : null;
      await tx.query(`insert into case_emails(id,case_id,parent_id,thread_id,message_id,sender,recipient,subject,body,created_at,delivery,cc)
        values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'demo',$11) on conflict do nothing`,
        [e.id,e.parentCaseNum,parent,parent??e.id,'<'+e.id+'@demo.invalid>',e.from,e.to,e.subject,e.body,instant(e.sentAt),e.id==="email-1"?["ketoan@example.org"]:[]]);
    }
    for (const {id,caller,calledAt,...data} of DEMO_CALLS) {
      if (!cases.has(data.parentCaseNum)) continue;
      const inserted = await tx.query("insert into records(id,app_id,data,created_by,updated_by,created_at) values($1,'calls',$2,$3,$3,$4) on conflict do nothing returning id",
        [id, JSON.stringify(data),users.get(caller)??owner,instant(calledAt)]);
      if (inserted.rows.length) await tx.query(`insert into record_links(relation_id,a_id,b_id)
        select id,$1,$2 from relations where app_a='customers' and app_b='calls' and name_a='calls' on conflict do nothing`,
        [DEMO_CASES.find(c=>c.num===data.parentCaseNum)!.customerId,id]);
    }
    if ((await tx.query('select 1 from apps where id = $1', ['hop-dong'])).rows.length) return;
    await tx.query(`insert into apps (id, name, type, icon, comments, sort_field, sort_order, search_fields) values ('hop-dong', 'Hợp đồng', 'record', 'document', true, 'signed_date', 'desc', '{name}')`);
    const audit4: FieldDef[] = [
      { name: 'createdAt', label: 'Ngày tạo', kind: 'datetime', auto: true }, { name: 'createdBy', label: 'Tạo bởi', kind: 'user', auto: true },
      { name: 'updatedAt', label: 'Chỉnh sửa lúc', kind: 'datetime', auto: true }, { name: 'updatedBy', label: 'Chỉnh sửa bởi', kind: 'user', auto: true },
    ];
    // Hợp đồng không có trường Bộ phận.
    await insertFields(tx, 'hop-dong', ([
      { name: 'name', label: 'Số hợp đồng', kind: 'text', required: true },
      { name: 'status', label: 'Trạng thái', kind: 'select', options: CONTRACT_STATUSES, required: true },
      { name: 'contract_type', label: 'Loại hợp đồng', kind: 'select', options: CONTRACT_TYPES, required: true },
      { name: 'contract_value', label: 'Giá trị hợp đồng (VNĐ)', kind: 'number' },
      { name: 'signed_date', label: 'Ngày ký', kind: 'date' },
      { name: 'maturity_date', label: 'Ngày đáo hạn', kind: 'date' },
      { name: 'contract_file', label: 'File hợp đồng', kind: 'file' },
      { name: 'note', label: 'Ghi chú', kind: 'longtext' },
      ...audit4,
    ] as FieldDef[]).map((f) => ({ ...f, system: ['name', 'note'].includes(f.name) || !!f.auto })));
    const rel = (await tx.query<{ id: string }>(`insert into relations (app_a, app_b, type, name_a, name_b) values ('customers', 'hop-dong', '1-n', 'contracts', 'customer') returning id`)).rows[0].id;
    await insertFields(tx, 'customers', [{ name: 'contracts', label: 'Hợp đồng', kind: 'relation', relationId: rel, side: 'a' }], await nextPosition(tx, 'customers'));
    await tx.query(`update fields set show_tab = true where app_id = 'customers' and name = 'contracts'`);
    await insertFields(tx, 'hop-dong', [{ name: 'customer', label: 'Khách hàng', kind: 'relation', relationId: rel, side: 'b' }], await nextPosition(tx, 'hop-dong'));

    for (const [i, c] of DEMO_CONTRACTS.entries()) {
      const data = { name: c.name, status: c.status, contract_type: c.type, contract_value: c.value, signed_date: c.signed, maturity_date: c.maturity, contract_file: c.file, ...(c.note ? { note: c.note } : {}) };
      const at = `${c.signed}T09:${String(i).padStart(2, '0')}:00Z`;
      const r = await tx.query<{ id: string }>('insert into records (app_id, data, created_by, updated_by, created_at, updated_at) values ($1,$2,$3,$3,$4,$4) returning id', ['hop-dong', JSON.stringify(data), owner, at]);
      if (available.has(c.customerId)) await tx.query('insert into record_links (relation_id, a_id, b_id) values ($1,$2,$3)', [rel, c.customerId, r.rows[0].id]);
    }
  });
  await seedTransactions(db);
}

async function seedTransactions(db:Db){
 const {DEMO_CONTRACTS}=await import('./demo-data.js');
 const sample=DEMO_CONTRACTS[0];
 await db.tx(async tx=>{
 const match=await tx.query(`select records.id,l.relation_id from records join record_links l on l.b_id=records.id
 join relations r on r.id=l.relation_id and r.app_a='customers' and r.app_b='hop-dong' and r.name_a='contracts' and r.name_b='customer'
 where records.app_id='hop-dong' and data->>'name'=$1 and data->>'contract_file'=$2
 and data->>'contract_value'=$3 and l.a_id=$4 for update of records`,
 [sample.name,sample.file,String(sample.value),sample.customerId]);
 if(match.rows.length!==1)return;
 const {id,relation_id}=match.rows[0];
 if((await tx.query('select 1 from transaction_feed where contract_id=$1',[id])).rows.length)return;
 // Không cấp lại quyền đã bị gỡ trên database cũ.
 if(!(await tx.query('select 1 from contract_transactions where contract_id=$1',[id])).rows.length){
 await tx.query(`insert into contract_roles select $1,id,'read' from users where username in ('hapt','hunglv','hongpt','tuanvm')
 and email=username||'@congty.example' on conflict do nothing`,[id]);
 }
 const samples=[
 ['withdraw','completed',200000000,0,0,200000000,1000000000,'Rút một phần vốn'],
 ['interest','completed',0,15000000,750000,14250000,1000000000,'Đã thanh toán lãi tháng 02/2025'],
 ['withdraw','failed',100000000,0,0,0,1000000000,'Ngân hàng từ chối, chưa trừ gốc'],
 ['interest','completed',0,12000000,600000,11400000,1000000000,'Đã thanh toán lãi tháng 04/2025'],
 ['withdraw','pending',50000000,0,0,0,1000000000,'Đang xử lý tại hệ thống nguồn'],
 ];
 for(const [i,[kind,status,principal,interest,tax,net,balance,note]] of samples.entries()){
 const period='2025-0'+(i+1);
 await tx.query(`insert into transaction_feed(source,external_id,contract_id,customer_id,relation_id,kind,status,occurred_at,source_updated_at,principal,interest,tax,net,balance,period,bank_ref,note)
 values('demo',$1,$2,$3,$4,$5,$6,$7,$7,$8,$9,$10,$11,$12,$13,$14,$15) on conflict do nothing`,
 ['GD-MAU-00'+(i+1),id,sample.customerId,relation_id,kind,status,period+'-15T09:30:00+07:00',principal,interest,tax,net,balance,interest?period:null,status==='completed'?'NH-MAU-00'+(i+1):null,note]);
 }
 });
}
