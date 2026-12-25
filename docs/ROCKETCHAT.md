# Tab Chat (Omnichannel)

## Hiện trạng: giao diện trong app, dữ liệu mẫu
Chưa nhúng Rocket.Chat. Tab **Chat** là giao diện native của app, chạy bằng dữ liệu mẫu (`src/data/chats.ts`, store: `chats`, `takeChat`, `sendChatMessage`, `closeChat`, `linkChatCase`).

Luồng nghiệp vụ:
1. Khách chủ động mở chat; hệ thống chuyển cho agent đang rảnh (khách chưa có agent nằm ở **Hàng chờ**).
2. Agent vào tab Chat: **Của tôi** (đang mở), **Hàng chờ** (bấm *Nhận chat*), **Đã đóng**.
3. Màn cuộc chat: thông tin khách (tự khớp khách hàng theo SĐT 9 số cuối hoặc email), Gọi/Email, khung tin nhắn, ô trả lời.
4. Agent bấm **Tạo case**: form có sẵn tiêu đề, nguồn "Chat", lý do liên hệ và khách hàng (nếu khớp); case được gắn với cuộc chat.
5. **Đóng chat** khi xong. Trang chủ hiện số **Chat đang mở** của chính người dùng.

## Chat và Cuộc gọi là app hệ thống có quan hệ
- **Chat** (`/chat`): n-1 với **Khách hàng** (một khách chat nhiều lần), 1-n với **Case** (một chat có thể phát sinh nhiều case). Chat khớp khách theo SĐT/email; khi nhận chat hoặc tạo case, app tự nối quan hệ.
- **Cuộc gọi** (`/calls`): n-1 với **Khách hàng**; cuộc gọi bấm từ app tự gắn khách theo số điện thoại.
- Ở bản ghi khách hàng có tab **Chat** và **Cuộc gọi** (lịch sử tương tác); ở chat có tab **Case**; ở case có trường **Chat**. Tên/nhãn/thứ tự các trường quan hệ chỉnh được ở Cài đặt, Quản lý app như mọi app khác.
- Backend (`seed.ts`) tự tạo app `chats`, `calls` và 3 quan hệ khi khởi động; dữ liệu chat/cuộc gọi vẫn là dữ liệu mẫu trong app.

## Khi nối Rocket.Chat
Chỉ cần thay nguồn dữ liệu của `chats` trong store bằng API; giao diện giữ nguyên.
Backend đã có sẵn (chưa dùng bởi app, có test) trong `backend/src/routes/chat.ts`:
- `GET /api/v1/chat/open`: các phòng Omnichannel đang mở của người dùng (qua `livechat/rooms?open=true&agents[]=…`).
- `GET /api/v1/chat/session`: token đăng nhập Rocket.Chat cho người dùng (qua `users.createToken`), dùng nếu sau này muốn nhúng WebView.

Cấu hình backend (`backend/.env`, mẫu trong `.env.example`): `ROCKETCHAT_URL`, `ROCKETCHAT_ADMIN_USER_ID`, `ROCKETCHAT_ADMIN_TOKEN` (Personal Access Token của tài khoản quản trị). Username CRM và Rocket.Chat phải giống nhau. Tên trường SĐT/email trong phòng chat có thể khác theo phiên bản Rocket.Chat.

Phía Rocket.Chat: bật Omnichannel, tạo Department (khớp Bộ phận CRM), thêm agent, đặt Routing là *Auto Selection* hoặc *Load Balancing*.

Việc còn lại khi nối thật: nhận tin nhắn theo thời gian thực (WebSocket hoặc webhook), gửi tin trả lời qua API, đồng bộ trạng thái nhận/đóng chat.
