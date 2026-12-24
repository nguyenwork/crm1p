# Tab Chat (Rocket.Chat)

## Luồng nghiệp vụ
1. Khách hàng mở chat (widget Omnichannel trên website/app của khách).
2. Rocket.Chat tự điều hướng cuộc chat tới một agent (không có thao tác "agent chủ động mở chat").
3. Agent trả lời ngay trong tab **Chat** của app (Rocket.Chat nhúng bằng WebView).
4. Khi cần ghi nhận vấn đề, agent bấm **Tạo case** (nút nổi ở tab Chat) và chọn khách hàng.

## Bật trong app
Trong `.env` ở thư mục gốc: `EXPO_PUBLIC_ROCKETCHAT_URL=https://chat.congty.vn`, rồi `npx expo start -c`.
Lần đầu đăng nhập Rocket.Chat ngay trong tab; phiên được giữ cho các lần mở sau (native).

## Cấu hình phía Rocket.Chat (tên menu có thể khác theo phiên bản)
- **Omnichannel**: bật Omnichannel, tạo Department (nên khớp các Bộ phận trong CRM), thêm agent.
- **Định tuyến**: Admin > Omnichannel > Routing, chọn *Auto Selection* hoặc *Load Balancing* để khách tự chuyển tới agent đang rảnh.
- **Nhúng (chỉ cần cho bản web)**: tab Chat trên web dùng iframe, nên máy chủ phải cho phép nhúng từ domain của app
  (Admin > General > Iframe Integration / không gửi `X-Frame-Options: DENY`). Trên điện thoại (WebView) không bị giới hạn này.

## Bước tiếp theo (chưa làm)
- Đăng nhập một lần: backend CRM cấp token Rocket.Chat cho user, app đẩy vào WebView (Iframe auth) để khỏi đăng nhập lần hai.
- Số "Chat đang mở" ở trang chủ: backend CRM gọi REST của Rocket.Chat (phòng Omnichannel đang mở của agent), app chỉ gọi backend CRM.
- Tạo case có sẵn thông tin khách: webhook Omnichannel của Rocket.Chat gửi về backend CRM, khớp khách theo SĐT/email, gắn cuộc chat vào case.
