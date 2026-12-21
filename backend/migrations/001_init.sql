-- Lược đồ ban đầu của crm1p backend.
-- Người dùng và bộ phận là bảng thật (đăng nhập, phân quyền). Mọi app khác dùng siêu dữ liệu (apps/fields/relations) + bảng records (JSONB).

create table departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  phone text not null default '',
  position text not null default '',
  username text not null unique,
  password_hash text not null,
  access text not null check (access in ('Quản trị viên', 'Quản lý', 'Nhân viên', 'Chỉ xem')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table user_departments (
  user_id uuid not null references users(id) on delete cascade,
  department_id uuid not null references departments(id) on delete cascade,
  primary key (user_id, department_id)
);
create index user_departments_department_idx on user_departments (department_id);

create table refresh_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

create table apps (
  id text primary key,
  name text not null unique,
  type text not null check (type in ('profile', 'workItem', 'record', 'catalog', 'setting')),
  icon text not null default 'document',
  comments boolean not null default false,
  active boolean not null default true,
  is_system boolean not null default false,
  -- 'table' = dữ liệu nằm ở bảng riêng (users, departments), 'records' = bảng records chung
  backing text not null default 'records' check (backing in ('table', 'records')),
  sort_field text not null default 'createdAt',
  sort_order text not null default 'desc' check (sort_order in ('asc', 'desc')),
  search_fields text[] not null default '{name}',
  created_at timestamptz not null default now()
);

create table relations (
  id uuid primary key default gen_random_uuid(),
  app_a text not null references apps(id) on delete cascade,
  app_b text not null references apps(id) on delete cascade,
  type text not null check (type in ('1-1', '1-n', 'n-1')),
  name_a text not null,
  name_b text not null,
  created_at timestamptz not null default now()
);

-- Tên trường (name) là tên API: ổn định, dùng cho API và workflow. Nhãn (label) chỉ để hiển thị.
create table fields (
  app_id text not null references apps(id) on delete cascade,
  name text not null,
  label text not null,
  kind text not null check (kind in ('text', 'longtext', 'number', 'date', 'phone', 'email', 'select', 'department', 'datetime', 'user', 'relation')),
  options jsonb,
  required boolean not null default false,
  hidden boolean not null default false,
  system boolean not null default false,
  auto boolean not null default false,
  relation_id uuid references relations(id) on delete cascade,
  side text check (side in ('a', 'b')),
  position integer not null,
  primary key (app_id, name)
);
create index fields_relation_idx on fields (relation_id);

create table records (
  id uuid primary key default gen_random_uuid(),
  app_id text not null references apps(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  created_by uuid references users(id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references users(id) on delete set null
);
create index records_app_created_idx on records (app_id, created_at desc);
create index records_app_updated_idx on records (app_id, updated_at desc);
create index records_data_gin on records using gin (data jsonb_path_ops);

-- Liên kết bản ghi theo quan hệ. a_id/b_id là id bản ghi (hoặc user/department) nên không dùng khóa ngoại.
create table record_links (
  relation_id uuid not null references relations(id) on delete cascade,
  a_id text not null,
  b_id text not null,
  primary key (relation_id, a_id, b_id)
);
create index record_links_b_idx on record_links (relation_id, b_id);

create table comments (
  id uuid primary key default gen_random_uuid(),
  app_id text not null references apps(id) on delete cascade,
  record_id uuid not null references records(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  text text not null,
  created_at timestamptz not null default now()
);
create index comments_record_idx on comments (record_id, created_at desc);

create table audit_log (
  id bigserial primary key,
  user_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_entity_idx on audit_log (entity, entity_id);
