# Chạy thử crm1p ở máy local (VS Code + Docker)

Gồm 2 phần: **backend** (Docker Compose: PostgreSQL + API) và **app** (Expo). Làm theo thứ tự.

## 0. Cần cài
- Git, Node.js 20 trở lên, VS Code
- Docker Desktop (Windows cần bật WSL2; mở Docker Desktop và chờ trạng thái "Running")

## 1. Lấy code từ GitHub về VS Code
```powershell
git clone https://github.com/nguyenwork/crm1p.git
cd crm1p
git checkout dev
code .
```
Đã có thư mục repo từ trước thì chỉ cần:
```powershell
cd crm1p
git checkout dev
git pull origin dev
```
Trong VS Code mở Terminal (Ctrl + `) để chạy các lệnh bên dưới.

## 2. Chạy backend bằng Docker
```powershell
cd backend
copy .env.example .env
notepad .env
```
Sửa trong `.env`:
- `POSTGRES_PASSWORD`: mật khẩu database (tự đặt)
- `JWT_SECRET`: chuỗi ngẫu nhiên dài ít nhất 32 ký tự
- `ADMIN_USERNAME` / `ADMIN_PASSWORD`: tài khoản quản trị đầu tiên (mật khẩu từ 8 ký tự)

Chạy:
```powershell
docker compose up -d --build
docker compose logs -f api        # thấy "Server listening" là xong (Ctrl+C để thoát xem log)
```
Kiểm tra: mở http://localhost:3000/health, thấy `{"ok":true}`.
Lần đầu khởi động, API tự tạo bảng và tài khoản quản trị. Dừng: `docker compose down` (dữ liệu giữ lại); xóa luôn dữ liệu: `docker compose down -v`.

### 2b. Không dùng được Docker: chạy backend chỉ bằng Node
Backend có chế độ PostgreSQL nhúng (PGlite), không cần Docker, dữ liệu lưu ở `backend/data`. Chỉ để thử trên máy cá nhân.
```powershell
cd backend
copy .env.example .env      # nếu chưa có; sửa JWT_SECRET (>= 32 ký tự) và ADMIN_PASSWORD
npm install
npm run dev
```
`npm run dev` tự đọc file `backend\.env`. Dòng `DATABASE_URL` phải để dạng comment (có `#` đầu dòng), nếu không backend sẽ tìm PostgreSQL thật ở localhost:5432.
Thấy "Dùng PostgreSQL nhúng" và "Server listening", mở được http://localhost:3000/health là xong. Giữ cửa sổ này mở khi dùng app (Ctrl+C để dừng).

## 3. Chạy app và nối với backend
Mở terminal mới ở thư mục gốc `crm1p`:
```powershell
copy .env.example .env
npm install
npx expo start -c
```
Địa chỉ API trong `.env` của app (`EXPO_PUBLIC_API_URL`):
| Chạy app ở | Đặt |
|---|---|
| Trình duyệt (nhấn `w`) | `http://localhost:3000` |
| Android emulator (nhấn `a`) | `http://10.0.2.2:3000` |
| Điện thoại thật (Expo Go, cùng wifi) | `http://<IP máy tính>:3000` (xem IP bằng `ipconfig`, dòng IPv4) |

Đổi `.env` xong phải chạy lại `npx expo start -c`. Điện thoại thật: nếu không vào được, cho phép cổng 3000 qua Windows Firewall.

Đăng nhập bằng `ADMIN_USERNAME` / `ADMIN_PASSWORD` đã đặt ở bước 2.

## 4. Nên thử gì
1. Khác → Cài đặt → Quản lý app → thêm app mới, thêm trường, thêm bản ghi.
2. Thêm quan hệ giữa hai app (ví dụ "Hợp đồng" và "Người dùng"), gắn liên kết ở màn chi tiết bản ghi.
3. Tắt app, mở lại: dữ liệu vẫn còn vì đã lưu ở PostgreSQL. Có thể xem thẳng bằng `docker compose exec db psql -U crm1p crm1p`.

## Giới hạn hiện tại khi nối API
- Từ API: đăng nhập, người dùng, bộ phận, app tùy chỉnh (trường, layout, bản ghi, bình luận), quan hệ.
- Vẫn là dữ liệu mẫu trong app (khởi động lại là mất): khách hàng, case, task, tài liệu. Có thể tạo quan hệ và liên kết tới các app này (server lưu id), nhưng bản ghi mẫu tạo thêm trong lúc chạy sẽ mất khi khởi động lại app, liên kết tới chúng thành "(đã xóa)".
- Cấu hình trường bổ sung/ẩn/đổi nhãn của 4 app hệ thống chưa lưu lên server.
- Phiên đăng nhập chỉ nhớ lại khi tải lại trang trên web; trên điện thoại cần đăng nhập lại sau khi tắt app.
- Chưa dùng HTTPS: chỉ để thử local. Triển khai thật cần reverse proxy (Caddy/Nginx) có HTTPS.

## Dữ liệu demo
Ở chế độ PostgreSQL nhúng (không đặt `DATABASE_URL`), lần chạy đầu backend tự tạo: 5 bộ phận (Dịch vụ khách hàng 5 người, Dịch vụ vận hành, Đơn vị kinh doanh, Pháp chế, Kế toán mỗi nơi 2 người), 13 người dùng (mật khẩu chung `Demo#12345`, ví dụ `hunglv`), app **Hợp đồng** với 20 hợp đồng gắn với 7 khách hàng (id 1 đến 7 trong dữ liệu mẫu của app). Tắt bằng `SEED_DEMO=false` trong `backend\.env`.
Dữ liệu demo chỉ được tạo khi chưa có app `hop-dong`. Nếu bạn đã tự tạo app Hợp đồng từ trước, dừng backend, xóa thư mục `backend\data` rồi chạy lại `npm run dev` để tạo mới (mất dữ liệu thử cũ).

## Tab quan hệ
Trường quan hệ phía "nhiều" (ví dụ Khách hàng → Hợp đồng, quan hệ 1-n): Cài đặt → Quản lý app → chọn app → Trường → sửa trường quan hệ → bật "Hiển thị dạng tab". Màn chi tiết bản ghi sẽ có tab riêng liệt kê các bản ghi liên kết.

## Gặp lỗi
- Docker báo `unexpected EOF` / `error reading from server: EOF` khi tải image hoặc `npm ci`: kết nối bị ngắt giữa chừng (mạng công ty/VPN/diệt virus, hoặc WSL thiếu RAM). Thử khởi động lại Docker Desktop, tắt VPN, tăng RAM cho WSL (`.wslconfig`: `memory=4GB`), hoặc dùng mục 2b.
- `Không kết nối được máy chủ`: sai địa chỉ trong `.env` của app, hoặc backend chưa chạy (`docker compose ps`).
- `docker compose` báo thiếu biến: chưa điền `.env` trong `backend/`.
- Quên mật khẩu admin khi đã tạo: `docker compose down -v` rồi chạy lại để tạo mới (mất dữ liệu thử).
