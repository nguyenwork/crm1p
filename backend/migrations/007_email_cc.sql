alter table case_emails
  add column cc text[] not null default '{}',
  add column deleted_at timestamptz;

-- Giữ khóa và Message-ID khi xóa để không xóa dây chuyền các thư con.
update case_emails set cc = array['ketoan@example.org']
where id='email-1' and delivery='demo';
