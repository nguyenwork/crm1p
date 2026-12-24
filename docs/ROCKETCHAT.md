# Tab Chat (Rocket.Chat Omnichannel)

## Luồng nghiệp vụ
1. Khách hàng chủ động mở chat (widget Omnichannel).
2. Rocket.Chat tự điều hướng cuộc chat tới một agent (không có thao tác "agent chủ động mở chat").
3. Agent trả lời trong tab **Chat** của app (Rocket.Chat nhúng bằng WebView; web dùng iframe).
4. Agent bấm **Tạo case**: chọn một trong các cuộc chat đang mở của mình; app khớp khách hàng theo SĐT (9 số cuối) hoặc email và điền sẵn tiêu đề, nguồn "Chat", lý do liên hệ.
5. Trang chủ hiện số **Chat đang mở** của chính người dùng đăng nhập (làm mới mỗi 30 giây).

## Cấu hình backend (`backend/.env`)
```
ROCKETCHAT_URL=https://chat.congty.vn
ROCKETCHAT_ADMIN_USER_ID=<userId của tài khoản quản trị Rocket.Chat>
ROCKETCHAT_ADMIN_TOKEN=<Personal Access Token của tài khoản đó>
```
- Tạo token: đăng nhập Rocket.Chat bằng tài khoản quản trị > My Account > Personal Access Tokens.
- Username người dùng CRM và Rocket.Chat phải giống nhau (khớp theo username).
- Token này chỉ nằm ở backend; app không bao giờ giữ.
- Backend gọi: `users.createToken` (đăng nhập một lần), `users.info`, `livechat/rooms?open=true&agents[]=…` (chat đang mở).
  Tài khoản quản trị cần quyền tương ứng (tạo token cho người khác, xem phòng Omnichannel). Tên trường SĐT/email của khách trong phòng chat có thể khác theo phiên bản; nếu thiếu, agent chọn khách thủ công trong form.
- Không đặt `ROCKETCHAT_URL` = tắt tích hợp: tab Chat vẫn mở được nếu app có `EXPO_PUBLIC_ROCKETCHAT_URL`, nhưng phải đăng nhập tay và không có số liệu.

## Cấu hình phía Rocket.Chat (tên menu có thể khác theo phiên bản)
- **Omnichannel**: bật, tạo Department (nên khớp Bộ phận trong CRM), thêm agent.
- **Định tuyến**: Admin > Omnichannel > Routing, chọn *Auto Selection* hoặc *Load Balancing* để khách tự chuyển tới agent đang rảnh.
- **Bản web (iframe)**: cho phép nhúng từ domain của app (Admin > General > Iframe Integration / không gửi `X-Frame-Options: DENY`). Tự đăng nhập trên web cần bật Admin > Accounts > Iframe; nếu chưa, đăng nhập tay một lần. Trên điện thoại (WebView) không bị giới hạn này và token được nạp sẵn.

## Chưa làm
- Gắn cuộc chat (transcript) vào case khi tạo case.
- Webhook từ Rocket.Chat để đẩy sự kiện chat mới về CRM theo thời gian thực (hiện app hỏi lại mỗi 30 giây).
