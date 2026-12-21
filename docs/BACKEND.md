# Đề xuất backend cho crm1p

Bản đề xuất, chưa triển khai. Mục tiêu: gọn, nhanh, chạy được ngay trên một máy nhỏ nhưng scale ngang được khi dữ liệu và người dùng tăng.

## Lựa chọn: Node.js + TypeScript (Fastify) + PostgreSQL
- **Cùng ngôn ngữ với app** (TypeScript): dùng chung kiểu `CustomApp`, `CustomField`, `CustomRelation` trong `src/apps/custom.ts`, không phải dịch mô hình sang ngôn ngữ khác.
- **Fastify**: nhanh, nhẹ, có validate JSON schema sẵn, plugin tốt (JWT, rate limit, OpenAPI).
- **PostgreSQL**: ACID cho dữ liệu CRM, JSONB cho trường tùy chỉnh, full-text search tiếng Việt (unaccent), read replica khi cần scale đọc.
- ORM/query: Kysely hoặc Drizzle (kiểu chặt, migration rõ ràng), tránh ORM nặng.

## Vì sao không chọn
- **PocketBase** (Go + SQLite): dựng nhanh nhất nhưng một file SQLite khó scale ngang, workflow phức tạp phải tự viết hook.
- **Directus / Hasura / Supabase**: trùng nhiều ý tưởng (trường, quan hệ do admin cấu hình) nhưng mô hình trường/layout/loại app của crm1p khác, về sau dễ vướng hạn chế của chúng. Có thể dùng như phương án thử nghiệm nhanh.
- **Mở rộng EspoCRM**: không phải hướng của app mới (app tự quản lý trường và quan hệ riêng).

## Mô hình dữ liệu (siêu dữ liệu + bản ghi)
- `apps(id, name, type, icon, comments, active, sort_field, sort_order, search_fields[])`
- `fields(app_id, name, label, kind, options jsonb, required, hidden, position)`: `name` là tên API, không đổi.
- `relations(id, app_a, app_b, type 1-1|1-n|n-1, name_a, name_b)` và `record_links(relation_id, a_id, b_id)` với ràng buộc unique theo loại quan hệ.
- `users` và `departments` là bảng thật (đăng nhập, phân quyền). Mọi app khác, kể cả app hệ thống (customers, cases, tasks, documents), dùng chung bảng `records(id, app_id, data jsonb, created_at, created_by, updated_at, updated_by)` với GIN index; app hệ thống chỉ khác ở chỗ có `is_system` và trường hệ thống không xóa được. Khi một app rất lớn hoặc cần lọc nặng, nâng riêng app đó lên bảng thật hoặc index biểu thức mà API giữ nguyên.
- `comments(record_ref, user_id, text, created_at)`, `audit_log` cho lịch sử chỉnh sửa.

## API
- REST + OpenAPI: `/apps`, `/apps/:app/fields`, `/apps/:app/relations`, `/apps/:app/records` (tìm kiếm `q`, lọc `f.<tên trường>`, sắp xếp, phân trang `page`/`limit`), `/apps/:app/records/:id`, `PUT /apps/:app/records/:id/links/:field`. Chi tiết: `backend/README.md`; hướng dẫn chạy local: `docs/CHAY_LOCAL.md`.
- Tên trường (API) chính là key trong JSON trả về, nên workflow và tích hợp (FreePBX, email) gọi theo tên ổn định, không bị ảnh hưởng khi đổi nhãn.
- Xác thực JWT (access ngắn hạn + refresh), mật khẩu băm argon2 (mật khẩu mock hiện tại chỉ để thử), phân quyền theo `access` và theo app.

## Scale
- API stateless: chạy nhiều bản sau load balancer.
- PostgreSQL: connection pool (PgBouncer), read replica cho danh sách/báo cáo, partition `records` theo `app_id` khi rất lớn.
- Redis: cache siêu dữ liệu (apps/fields/relations đổi ít), rate limit, hàng đợi.
- Workflow/tác vụ nền: BullMQ (Redis) hoặc pg-boss (chỉ cần Postgres); sự kiện "bản ghi tạo/sửa" đẩy vào hàng đợi.
- Tệp đính kèm: S3 tương thích (MinIO nếu tự host), DB chỉ giữ metadata.
- Triển khai: Docker Compose cho giai đoạn đầu; sau đó Kubernetes hoặc dịch vụ container quản lý.

## Lộ trình
Trạng thái: bước 1 và 2 đã xong trong `backend/` (có test), phần seed gồm cả app hệ thống; bước 3 (nối app) chưa làm.
1. Khung dự án, kết nối DB, migration, xác thực, người dùng/bộ phận.
2. Siêu dữ liệu app/trường/quan hệ + API bản ghi tổng quát (app tùy chỉnh).
3. Chuyển app hệ thống (khách hàng, case, task, giấy tờ) sang API; app đổi `store.tsx` thành lớp gọi API.
4. Bình luận/lịch sử, tệp đính kèm, workflow.
