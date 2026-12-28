create table contract_roles (
 contract_id text references records(id) on delete cascade,
 user_id text references users(id) on delete cascade,
 role text not null check(role in ('read','maker','approver','accountant')),
 primary key(contract_id,user_id)
);
create table contract_transactions (
 id text primary key default new_id(),
 request_id text unique not null,
 contract_id text not null references records(id) on delete restrict,
 customer_id text not null references records(id) on delete restrict,
 relation_id uuid not null,
 foreign key(relation_id,customer_id,contract_id) references record_links(relation_id,a_id,b_id) deferrable initially deferred,
 kind text not null check(kind in ('withdraw','interest','close','reverse')),
 principal bigint not null check(principal>=0),
 interest bigint not null check(interest>=0),
 tax bigint not null default 0 check(tax>=0 and tax<=interest),
 fee bigint not null default 0 check(fee>=0 and fee<principal+interest-tax),
 period text not null default '',
 effective date not null,
 note text not null default '',
 status text not null check(status in ('draft','submitted','approved','uncertain','settled','rejected','cancelled')),
 reversal_of text references contract_transactions(id),
 reversed boolean not null default false,
 maker text not null references users(id),
 approver text references users(id),
 accountant text references users(id),
 created_at timestamptz not null default now(),
 approved_at timestamptz,
 paid_at timestamptz,
 settled_at timestamptz,
 bank_ref text unique,
 evidence text,
 reason text,
 check(status<>'settled' or (paid_at is not null and settled_at is not null and bank_ref is not null and evidence is not null and accountant is not null and approver is not null)),
 check((kind='reverse')=(reversal_of is not null)),
 check(maker<>approver and maker<>accountant and accountant<>approver)
);
create index transaction_history on contract_transactions(contract_id,effective desc);
create unique index transaction_reversal on contract_transactions(reversal_of) where status not in ('cancelled','rejected');
create unique index interest_period on contract_transactions(contract_id,period)
 where interest>0 and not reversed and kind<>'reverse' and status not in ('draft','cancelled','rejected');

create function guard_contract_amount() returns trigger language plpgsql as $$
begin
 if old.app_id='hop-dong' and (old.data->>'contract_value',old.data->>'signed_date',old.data->>'name')
 is distinct from (new.data->>'contract_value',new.data->>'signed_date',new.data->>'name')
 and exists(select 1 from contract_transactions where contract_id=old.id)
 then raise exception 'Hợp đồng đã phát sinh giao dịch.' using errcode='23514',constraint='locked_contract'; end if;
 return new;
end $$;
create trigger lock_contract before update of data on records for each row execute function guard_contract_amount();
