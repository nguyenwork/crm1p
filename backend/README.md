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

## Phân quyền bản ghi

Áp dụng cho app có backing `records`, gồm danh sách, tổng số, tìm kiếm, chi tiết, bình luận và cả hai đầu liên kết. App lưu cục bộ (`external`), danh bạ người dùng và Rocket.Chat có phạm vi riêng.

| Vai trò | Xem | Tạo, sửa, bình luận và liên kết | Xóa |
|---|---|---|---|
| Quản trị viên | Tất cả | Có | Có |
| Quản lý | Cá nhân và bộ phận mình thuộc | Trong phạm vi | Không |
| Nhân viên | Cá nhân | Trong phạm vi | Không |
| Chỉ xem | Cá nhân | Không | Không |

Quyền cá nhân thuộc về người xử lý (`assignee`, kiểu user). Khi chưa giao, quyền này thuộc người tạo. Bộ phận xác định bằng `department` (kiểu department). Quản lý được giao cho thành viên của bộ phận mình quản lý. Nhân viên tạo cho mình và chỉ được chọn bộ phận mình thuộc. Chỉ quản trị viên được chuyển hồ sơ ra ngoài phạm vi. Việc gỡ người xử lý trả quyền cá nhân cho người tạo.

Trước khi triển khai, rà soát hai tên trường trên và các bản ghi cũ. App thiếu cả hai trường chỉ hiển thị cho người tạo và quản trị viên. Để chia sẻ, quản trị viên thêm trường đúng kiểu và cập nhật dữ liệu. Bản ghi không có người tạo, người xử lý hay bộ phận chỉ quản trị viên thấy. Không tự động cấp quyền theo tên người dùng hay suy đoán phòng ban.

Chỉ quản trị viên được thay đổi app, trường, quan hệ, người dùng và bộ phận. Ngày dùng dạng `YYYY-MM-DD`. Tên trường (API) không đổi sau khi tạo, nhãn đổi được.

## Lưu ý
- Mật khẩu băm argon2; refresh token lưu dạng sha256.
- Chưa có: tệp đính kèm, workflow, phân quyền theo từng app, giới hạn tốc độ ngoài đăng nhập/refresh.
