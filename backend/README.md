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

Áp dụng cho app tùy chỉnh và các bản ghi nghiệp vụ lưu trên server, gồm danh sách, tổng số, tìm kiếm, chi tiết, bình luận và cả hai đầu liên kết. Danh bạ người dùng và Rocket.Chat có phạm vi riêng.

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

## Nâng cấp dữ liệu nghiệp vụ

Sao lưu PostgreSQL trước khi nâng cấp. Khởi động backend trước frontend để chạy migration `005_business.sql`. Migration tạo sequence mã Case bắt đầu từ 100000 và chỉ mục CIF duy nhất. Mã Case dạng số được dùng làm ID liên kết. Khách hàng, Task và cuộc gọi dùng ID do PostgreSQL cấp. Dữ liệu chỉ tồn tại trong bộ nhớ của phiên app cũ không tự chuyển sang server.

- `GET /api/v1/business` trả bản ghi nghiệp vụ và các bình luận được phép đọc.
- `POST /api/v1/business/:app` tạo bản ghi. `PATCH` và `DELETE` dùng đường dẫn có thêm `/:id`. Các giá trị app là `customers`, `cases`, `tasks`, `calls`.
- Task tham chiếu Case qua `caseNum`. Khách hàng của Task lấy từ Case. Việc giao Case không tự cấp quyền xem toàn bộ hồ sơ khách hàng.
- Tài khoản thuộc nhiều bộ phận mặc định tạo khách hàng ở bộ phận đầu tiên trong danh sách tài khoản. Case chọn bộ phận trên form.
- Liên kết cũ thiếu một đầu không hiện trong danh sách. Chạy lại seed demo trong môi trường thử nghiệm để bổ sung 7 khách hàng cho hợp đồng mẫu. Không bật seed demo trong production.
- Xem [hướng dẫn Chat](../docs/ROCKETCHAT.md). Cuộc gọi chỉ ghi nhật ký trong CRM, chưa kết nối tổng đài.

Để thử trên web, cấu hình `EXPO_PUBLIC_API_URL=http://localhost:3000` rồi chạy Expo ở cổng 3001. Khi thiếu biến này app chạy dữ liệu mẫu và không áp dụng quyền từ backend.

## Kiểm tra dữ liệu trên máy cá nhân

Dừng backend trước khi mở lại cùng thư mục PGlite. Trong thư mục `backend`, chạy `npm ci` rồi `npm run data:check`. Lệnh đếm bản ghi không lọc theo người dùng, không in nội dung hồ sơ. Khi có `DATABASE_URL`, lệnh dùng PostgreSQL tương ứng. Nếu không, kiểm tra thư mục `PGLITE_DIR` hoặc `backend/data`. Sao lưu database trước khi nâng cấp.

Chạy `npm run dev` để áp dụng các migration còn thiếu, bao gồm 009_transaction_feed. Với PGlite thử nghiệm, dữ liệu mẫu mặc định bật trừ khi `SEED_DEMO=false`. Chế độ này bổ sung khách hàng, Case, Task, nhật ký cuộc gọi và email mẫu vào dữ liệu demo cũ, giữ những bản ghi đã có. Không bật seed trên database chứa dữ liệu thật vì seed còn tạo tài khoản demo. Hợp đồng mẫu được tạo khi chưa có app Hợp đồng. Bản ghi chỉ lưu trong bộ nhớ của ứng dụng cũ không có bản sao trong PostgreSQL.

## Email

Tab Email của khách hàng tổng hợp các Case được phép đọc. Phản hồi giữ Case, luồng và thư cha. Nếu thư chỉ lưu trong CRM, phản hồi cũng chỉ lưu trong CRM. Không dùng dữ liệu mẫu để gửi email thật.

SMTP mặc định tắt. Để gửi với PostgreSQL riêng, tắt seed demo, cấu hình các biến SMTP theo `.env.example` và khởi động lại backend. Dùng TLS trực tiếp ở cổng 465 hoặc STARTTLS ở cổng 587. Khi nút hiển thị **Gửi email**, thư sẽ gửi qua máy chủ đã cấu hình. Khi nút hiển thị **Lưu vào CRM**, không gửi ra ngoài. Trả lời thư đã gửi hoặc nhận sử dụng Message-ID, In-Reply-To và References. Chưa tự nhập thư đến từ IMAP hoặc webhook.

Menu ba chấm của mỗi thư cho phép trả lời trong cùng luồng. Với thư đến, **Trả lời** gửi cho người gửi. Với thư đi, phản hồi gửi cho người nhận chính. **Trả lời tất cả** thêm Cc của chính thư được chọn, bỏ địa chỉ trùng và địa chỉ gửi của CRM. Khi soạn thư mới, nhập nhiều địa chỉ Cc cách nhau bằng dấu phẩy hoặc dấu chấm phẩy. Hiện mỗi thư có một người nhận chính.

Quản trị viên có thể xóa mềm từng thư khỏi CRM. Thư bị ẩn với mọi người, vẫn lưu trong database và không bị thu hồi ở hộp thư người nhận. Các phản hồi còn lại vẫn giữ luồng và có thể tiếp tục trả lời. Để thử cả hai kiểu phản hồi trên dữ liệu mẫu, mở Case 12335 và chọn thư đầu tiên của khách hàng có Cc.

## Giao dịch hợp đồng

Xem [hướng dẫn phân quyền và tra cứu dữ liệu mẫu](../docs/GIAO_DICH_HOP_DONG.md). Lệnh `npm run data:check` đếm các giao dịch từ nguồn khi đã có migration 009.
