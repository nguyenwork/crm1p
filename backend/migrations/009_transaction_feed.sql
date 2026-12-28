-- Lịch sử nghiệp vụ cũ vẫn ở contract_transactions. Không coi yêu cầu nội bộ là giao dịch từ hệ thống nguồn.
create table transaction_feed (
 source text not null,
 external_id text not null,
 contract_id text not null references records(id) on delete restrict,
 customer_id text not null references records(id) on delete restrict,
 relation_id uuid not null,
 foreign key (relation_id,customer_id,contract_id) references record_links(relation_id,a_id,b_id) deferrable initially deferred,
 kind text not null check (kind in ('withdraw','interest','close','reverse')),
 status text not null check (status in ('completed','pending','failed','cancelled','reversed')),
 occurred_at timestamptz not null,
 source_updated_at timestamptz not null,
 received_at timestamptz not null default now(),
 principal bigint not null default 0,
 interest bigint not null default 0,
 tax bigint not null default 0,
 fee bigint not null default 0,
 net bigint not null,
 balance bigint,
 period text,
 bank_ref text,
 note text,
 primary key(source,external_id)
);
create index transaction_feed_contract on transaction_feed(contract_id,occurred_at desc);
-- Quyền cũ chỉ còn giá trị xem, không cấp quyền thao tác tài chính.
update contract_roles set role='read' where role<>'read';
alter table contract_roles add constraint contract_read_only check(role='read');
