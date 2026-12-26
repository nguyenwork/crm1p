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

## Chạy với backend

Xem [cấu hình backend và phân quyền](backend/README.md) và [tích hợp Chat](docs/ROCKETCHAT.md).
Khi thiếu `EXPO_PUBLIC_API_URL`, app dùng tài khoản và dữ liệu demo trên thiết bị. Để kiểm tra phân quyền, chạy backend, cấu hình URL API và đăng nhập bằng người dùng trên server.

Các tính năng gửi email, gọi qua tổng đài và giấy tờ khách hàng chưa có đầy đủ đồng bộ với dịch vụ thật.
