# 1P CRM (React Native + Expo)

## Chạy bằng VS Code
1. Cài Node.js bản LTS và VS Code (đều miễn phí).
2. Giải nén, mở thư mục `crm-1p` trong VS Code (File > Open Folder).
3. Mở Terminal (Terminal > New Terminal):

       npm install
       npx expo start

4. Bấm `w` để xem trên trình duyệt, hoặc dùng app **Expo Go** trên điện thoại quét mã QR
   (điện thoại và máy tính cùng mạng Wi-Fi).

## Cấu trúc
- `src/app/` – **quy ước: mỗi module là một thư mục có đủ `index.tsx` (danh sách) và `[id].tsx` (chi tiết)**, kể cả module thêm sau này; `index.tsx` gốc = đăng nhập, `home.tsx` = trang chủ
- `src/components/` – thành phần dùng chung
- `src/theme.ts` – màu sắc, trạng thái
- `src/data/mock.ts` – dữ liệu mẫu; `store.tsx` – trạng thái dùng chung

## Việc cần làm trước khi dùng thật
- Thay kiểm tra đăng nhập demo trong `src/app/index.tsx` bằng API thật.
- Đổi email IT/Admin trong cùng file.
- Thay dữ liệu mẫu bằng API (ví dụ EspoCRM). "Hôm nay" đang cố định là 09/12/2026 (`TODAY`).
- Các nút Thêm mới, "Tạo case", "⋮", "Quên mật khẩu?" và ô "Ghi nhớ đăng nhập" mới chỉ có giao diện.
