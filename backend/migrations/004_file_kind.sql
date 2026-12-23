alter table fields drop constraint fields_kind_check;
alter table fields add constraint fields_kind_check check (kind in ('text', 'longtext', 'number', 'date', 'phone', 'email', 'select', 'department', 'datetime', 'user', 'relation', 'file'));
