-- App "external": dữ liệu chưa nằm ở server (khách hàng, case, task, tài liệu còn là dữ liệu mẫu trong app).
-- Server vẫn giữ siêu dữ liệu, trường quan hệ và liên kết của các app này; id bản ghi được tin theo app gửi lên.
alter table apps drop constraint apps_backing_check;
alter table apps add constraint apps_backing_check check (backing in ('table', 'records', 'external'));
update apps set backing = 'external' where id in ('customers', 'cases', 'tasks', 'documents');

-- Trường quan hệ phía "nhiều" có thể hiển thị thành tab ở màn chi tiết bản ghi.
alter table fields add column show_tab boolean not null default false;
