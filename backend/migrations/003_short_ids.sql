-- Mã bản ghi ngắn: 15 ký tự gồm chữ thường và số (hiện trên URL). Bản ghi cũ giữ mã cũ.
create function new_id() returns text language sql volatile as $$
  select string_agg(substr('0123456789abcdefghijklmnopqrstuvwxyz', 1 + floor(random() * 36)::int, 1), '')
  from generate_series(1, 15)
$$;

do $$
declare r record;
begin
  for r in
    select conrelid::regclass::text as t, conname from pg_constraint
    where contype = 'f' and confrelid in ('users'::regclass, 'departments'::regclass, 'records'::regclass)
  loop
    execute format('alter table %s drop constraint %I', r.t, r.conname);
  end loop;
end $$;

alter table departments alter column id drop default;
alter table departments alter column id type text using id::text;
alter table departments alter column id set default new_id();

alter table users alter column id drop default;
alter table users alter column id type text using id::text;
alter table users alter column id set default new_id();

alter table records alter column id drop default;
alter table records alter column id type text using id::text;
alter table records alter column id set default new_id();

alter table user_departments alter column user_id type text using user_id::text;
alter table user_departments alter column department_id type text using department_id::text;
alter table refresh_tokens alter column user_id type text using user_id::text;
alter table records alter column created_by type text using created_by::text;
alter table records alter column updated_by type text using updated_by::text;
alter table comments alter column record_id type text using record_id::text;
alter table comments alter column user_id type text using user_id::text;
alter table audit_log alter column user_id type text using user_id::text;

alter table user_departments add foreign key (user_id) references users(id) on delete cascade;
alter table user_departments add foreign key (department_id) references departments(id) on delete cascade;
alter table refresh_tokens add foreign key (user_id) references users(id) on delete cascade;
alter table records add foreign key (created_by) references users(id) on delete set null;
alter table records add foreign key (updated_by) references users(id) on delete set null;
alter table comments add foreign key (record_id) references records(id) on delete cascade;
alter table comments add foreign key (user_id) references users(id) on delete set null;
