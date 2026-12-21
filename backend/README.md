# crm1p backend

Fastify + PostgreSQL (TypeScript). Thiết kế và lý do chọn: `../docs/BACKEND.md`.

## Chạy bằng Docker Compose (server riêng/VPS)
```bash
cd backend
cp .env.example .env     # sửa POSTGRES_PASSWORD, JWT_SECRET (>= 32 ký tự), ADMIN_PASSWORD
docker compose up -d --build
curl localhost:3000/health
```
Khi khởi động, API tự chạy migration và seed (idempotent): app hệ thống + tài khoản quản trị từ `ADMIN_*` (chỉ tạo khi bảng người dùng còn trống). Nên đặt reverse proxy (Caddy/Nginx) có HTTPS phía trước cổng 3000.

## Phát triển
```bash
npm install
npm run dev        # cần DATABASE_URL, JWT_SECRET trong môi trường
npm test           # dùng PGlite, không cần Postgres
npm run typecheck
```

## API (tiền tố `/api/v1`, JSON, `Authorization: Bearer <accessToken>`)
| Nhóm | Endpoint |
|---|---|
| Xác thực | `POST /auth/login`, `POST /auth/refresh` (xoay vòng), `POST /auth/logout`, `GET /me` |
| Người dùng / bộ phận | `GET/POST /users`, `GET/PATCH/DELETE /users/:id`, tương tự `/departments` (xóa bộ phận: `?replacementId=`) |
| App | `GET /apps` (kèm trường + quan hệ), `POST /apps`, `PATCH/DELETE /apps/:id` |
| Trường | `POST /apps/:id/fields`, `PATCH/DELETE /apps/:id/fields/:name`, `PUT /apps/:id/layout` |
| Quan hệ | `GET/POST /relations`, `PATCH/DELETE /relations/:id` |
| Bản ghi | `GET/POST /apps/:app/records` (`q`, `f.<tên>`, `sort`, `order`, `page`, `limit`), `GET/PATCH/DELETE .../:id`, `PUT .../:id/links/:field` (`{ids}`), `GET/POST .../:id/comments` |

Quyền: đọc cho mọi người dùng đăng nhập; ghi bản ghi cần quyền khác "Chỉ xem"; thay đổi app/trường/quan hệ/người dùng/bộ phận chỉ quản trị viên. Ngày dùng dạng `YYYY-MM-DD`. Tên trường (API) không đổi sau khi tạo; nhãn đổi được.

## Lưu ý
- Mật khẩu băm argon2; refresh token lưu dạng sha256.
- Chưa có: tệp đính kèm, workflow, phân quyền theo từng app, giới hạn tốc độ ngoài đăng nhập/refresh.
